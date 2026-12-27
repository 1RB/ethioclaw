import type { RouterInputs, RouterOutputs } from "~/clients/trpc";
import { getFileUrl } from "~/server/api/routers/conversation/get-file-url";
import type { ThreadFilePart } from "~/server/api/routers/conversation/thread-message";
import { INSTANCE_HEADER } from "~/server/api/instance-header";
import { formatSize } from "~/server/files/format-size";
import { setLocalPreview } from "../files/local-previews";
import { isPictureType } from "../files/shown-file";
import { describeRejected } from "./describe-rejected";
import { prepareFile, type PreparedFile } from "./prepare-file";
import { readAttachments, writeAttachments } from "./saved-attachments";
import { sendBytes } from "./send-bytes";
import { getUploadRefusal } from "./get-upload-refusal";

const AT_ONCE = 3;
/** Progress shows in steps of this, so the field isn't drawn for every packet. */
const STEP = 0.05;

export interface Attachment {
  /** Of this page only. */
  id: string;
  name: string;
  mediaType: string;
  size: number;
  /** Null for anything but a picture, and until it is known. */
  previewUrl: string | null;
  state: "preparing" | "uploading" | "ready" | "failed";
  /** From 0 to 1. */
  progress: number;
  /** What a message is sent with. Null until it is ready. */
  file: ThreadFilePart | null;
}

interface Upload {
  item: Attachment;
  addedAt: number;
  source: File | null;
  isPhoto: boolean;
  prepared: PreparedFile | null;
  /** Its place on the server, from the moment there is one. */
  fileId: string | null;
  /** One for each try. */
  controller: AbortController | null;
}

export interface UploadsState {
  items: Attachment[];
  /** Why something wasn't added. */
  problem: string | null;
}

interface UploadsOptions {
  instanceId: string;
  maxCount: number;
  getMaxBytes: () => Promise<number>;
  /** Undefined until it has been asked for. */
  getKnownMaxBytes: () => number | undefined;
  prepare: (
    input: RouterInputs["files"]["prepareUpload"],
  ) => Promise<RouterOutputs["files"]["prepareUpload"]>;
  finish: (fileId: string) => Promise<RouterOutputs["files"]["finishUpload"]>;
  discard: (fileId: string) => Promise<void>;
  onChange: (state: UploadsState) => void;
}

/**
 * The files of the message being written. Each is uploaded as soon as it is added,
 * so sending is quick, and what has arrived is kept with the draft.
 */
export class AttachmentUploads {
  private uploads: Upload[] = [];
  private problem: string | null = null;
  private running = 0;
  private waiting: Array<() => void> = [];

  constructor(private readonly options: UploadsOptions) {}

  /** Takes over what is kept, also when another tab added or sent some. */
  load(): void {
    const known = new Map(
      this.uploads.map((upload) => [upload.fileId, upload]),
    );
    const kept = readAttachments(this.options.instanceId).map(
      ({ file, addedAt }): Upload =>
        known.get(file.fileId) ?? {
          item: {
            id: crypto.randomUUID(),
            name: file.name,
            mediaType: file.mediaType,
            size: file.size,
            previewUrl: isPictureType(file.mediaType) ? file.url : null,
            state: "ready",
            progress: 1,
            file,
          },
          addedAt,
          source: null,
          isPhoto: false,
          prepared: null,
          fileId: file.fileId,
          controller: null,
        },
    );
    const keptIds = new Set(kept.map(({ fileId }) => fileId));
    const own = this.uploads.filter(
      ({ item, fileId }) => item.state !== "ready" && !keptIds.has(fileId),
    );
    this.uploads = [...kept, ...own];
    this.tell();
  }

  /** `isPhoto` for those that may get smaller. */
  add(files: File[], { isPhoto }: { isPhoto: boolean }): void {
    const { maxCount, getKnownMaxBytes } = this.options;
    const maxBytes = getKnownMaxBytes() ?? Infinity;
    // Most pictures get smaller first, and are looked at again after that
    const isTooLarge = ({ size, type }: File) =>
      size > maxBytes && !/^image\/(?!gif|svg)/.test(type);
    const empty = files.filter(({ size }) => size === 0);
    const large = files.filter(isTooLarge);
    const fitting = files.filter(
      (file) => !empty.includes(file) && !large.includes(file),
    );
    const taken = fitting.slice(0, Math.max(0, maxCount - this.uploads.length));

    this.problem = describeRejected({
      empty,
      large,
      maxBytes,
      extraCount: fitting.length - taken.length,
      maxCount,
    });
    const added = taken.map(
      (source): Upload => ({
        item: {
          id: crypto.randomUUID(),
          name: source.name,
          mediaType: source.type,
          size: source.size,
          previewUrl: null,
          state: "preparing",
          progress: 0,
          file: null,
        },
        addedAt: Date.now(),
        source,
        isPhoto,
        prepared: null,
        fileId: null,
        controller: null,
      }),
    );
    this.uploads = [...this.uploads, ...added];
    this.tell();
    added.forEach((upload) => void this.run(upload));
  }

  setProblem(problem: string | null): void {
    this.problem = problem;
    this.tell();
  }

  retry(id: string): void {
    const upload = this.uploads.find(({ item }) => item.id === id);
    if (upload?.item.state === "failed") void this.run(upload);
  }

  retryAll(): void {
    this.uploads.forEach(({ item }) => this.retry(item.id));
  }

  /** It goes on in the background for as long as it can come back. */
  remove(id: string): { undo: () => void; forget: () => void } {
    const index = this.uploads.findIndex(({ item }) => item.id === id);
    const upload = this.uploads[index];
    if (!upload) return { undo: () => undefined, forget: () => undefined };
    this.uploads = this.uploads.filter((other) => other !== upload);
    this.problem = null;
    this.tell();
    return {
      undo: () => {
        if (this.uploads.length >= this.options.maxCount) {
          this.forget(upload);
          return this.setProblem(
            `${upload.item.name} didn't fit any more. A message can have up to ${this.options.maxCount} files.`,
          );
        }
        this.uploads = [
          ...this.uploads.slice(0, index),
          upload,
          ...this.uploads.slice(index),
        ];
        this.tell();
      },
      forget: () => this.forget(upload),
    };
  }

  /** After they were sent. They belong to the message now. */
  clear(): void {
    this.uploads = [];
    this.problem = null;
    this.tell();
  }

  dispose(): void {
    this.uploads.forEach(({ controller }) => controller?.abort());
  }

  private forget(upload: Upload): void {
    upload.controller?.abort();
    upload.source = null;
    if (upload.prepared?.previewUrl) {
      URL.revokeObjectURL(upload.prepared.previewUrl);
    }
    this.discard(upload);
  }

  private discard(upload: Upload): void {
    const { fileId } = upload;
    upload.fileId = null;
    // What is left there is removed after a while
    if (fileId) void this.options.discard(fileId).catch(() => undefined);
  }

  private change(upload: Upload, change: Partial<Attachment>): void {
    upload.item = { ...upload.item, ...change };
    this.tell();
  }

  private tell(): void {
    const { instanceId, onChange } = this.options;
    writeAttachments(
      instanceId,
      this.uploads.flatMap(({ item, addedAt }) =>
        item.file ? [{ file: item.file, addedAt }] : [],
      ),
    );
    onChange({
      items: this.uploads.map(({ item }) => item),
      problem: this.problem,
    });
  }

  private refuse(upload: Upload, reason: string): void {
    this.uploads = this.uploads.filter((other) => other !== upload);
    this.problem = `${upload.item.name} wasn't added. ${reason}`;
    this.forget(upload);
    this.tell();
  }

  private async run(upload: Upload): Promise<void> {
    const { source } = upload;
    if (!source) return;
    const controller = new AbortController();
    upload.controller = controller;
    const { signal } = controller;
    this.change(upload, {
      state: upload.prepared ? "uploading" : "preparing",
      progress: 0,
    });
    await this.takeTurn();
    try {
      signal.throwIfAborted();
      // The one before may still be half there, and would take up room
      this.discard(upload);
      const maxBytes = await this.options.getMaxBytes();
      upload.prepared ??= await prepareFile(source, {
        isPhoto: upload.isPhoto,
        maxBytes,
      });
      const { blob, name, mediaType, previewUrl } = upload.prepared;
      signal.throwIfAborted();
      if (blob.size > maxBytes) {
        return this.refuse(
          upload,
          `It has ${formatSize(blob.size)}, and a file can have up to ${formatSize(maxBytes)}.`,
        );
      }
      this.change(upload, {
        state: "uploading",
        name,
        mediaType,
        size: blob.size,
        previewUrl,
      });
      await this.send(upload, upload.prepared, signal);
    } catch (error) {
      if (signal.aborted) return;
      const refusal = upload.fileId ? null : getUploadRefusal(error);
      if (refusal) this.refuse(upload, refusal);
      else this.change(upload, { state: "failed" });
    } finally {
      this.endTurn();
    }
  }

  private async send(
    upload: Upload,
    { blob, name, mediaType, previewUrl }: PreparedFile,
    signal: AbortSignal,
  ): Promise<void> {
    const place = await this.options.prepare({
      name: name || "File",
      mediaType,
      size: blob.size,
    });
    upload.fileId = place.fileId;
    if (signal.aborted) return this.discard(upload);

    await sendBytes({
      body: blob,
      signal,
      onProgress: (progress) => {
        const step = Math.floor(progress / STEP) * STEP;
        if (step > upload.item.progress)
          this.change(upload, { progress: step });
      },
      ...(place.uploadUrl
        ? {
            method: "PUT",
            url: place.uploadUrl,
            headers: { "Content-Type": place.mediaType },
          }
        : {
            method: "POST",
            url: `/api/files/upload?fileId=${encodeURIComponent(place.fileId)}`,
            headers: {
              "Content-Type": "application/octet-stream",
              [INSTANCE_HEADER]: this.options.instanceId,
            },
          }),
    });

    const info = await this.options.finish(place.fileId);
    if (signal.aborted) return;
    if (previewUrl) setLocalPreview(info.fileId, previewUrl);
    this.change(upload, {
      state: "ready",
      progress: 1,
      name: info.name,
      mediaType: info.mediaType,
      size: info.size,
      file: {
        type: "file",
        fileId: info.fileId,
        name: info.name,
        mediaType: info.mediaType,
        size: info.size,
        url: getFileUrl(info.fileId),
        width: info.width ?? upload.prepared?.width ?? null,
        height: info.height ?? upload.prepared?.height ?? null,
        isVoice: false,
      },
    });
  }

  private async takeTurn(): Promise<void> {
    if (this.running >= AT_ONCE) {
      // Whoever ends gives its turn away
      await new Promise<void>((resolve) => this.waiting.push(resolve));
    } else this.running++;
  }

  private endTurn(): void {
    const next = this.waiting.shift();
    if (next) next();
    else this.running--;
  }
}
