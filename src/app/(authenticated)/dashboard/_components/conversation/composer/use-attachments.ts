"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { trpc } from "~/clients/trpc";
import { MAX_MESSAGE_FILES } from "~/server/api/routers/conversation/send-message.schema";
import { AttachmentUploads, type UploadsState } from "./attachment-uploads";
import { getAttachmentsKey, readAttachments } from "./saved-attachments";

const NOTHING: UploadsState = { items: [], problem: null };
const LIMITS = { staleTime: Infinity };

/** What goes along with the words: files that are being uploaded, or are there already. */
export function useAttachments(instanceId: string) {
  const [state, setState] = useState(NOTHING);
  const uploadsRef = useRef<AttachmentUploads | null>(null);
  const utils = trpc.useUtils();
  const utilsRef = useRef(utils);
  utilsRef.current = utils;
  // Known ahead, so that a file that is too large is refused at once
  trpc.files.getLimits.useQuery(undefined, {
    ...LIMITS,
    enabled: instanceId !== "",
  });

  useEffect(() => {
    if (!instanceId) return;
    const uploads = new AttachmentUploads({
      instanceId,
      maxCount: MAX_MESSAGE_FILES,
      getMaxBytes: async () =>
        (await utilsRef.current.files.getLimits.fetch(undefined, LIMITS))
          .maxBytes,
      getKnownMaxBytes: () =>
        utilsRef.current.files.getLimits.getData()?.maxBytes,
      prepare: (input) =>
        utilsRef.current.client.files.prepareUpload.mutate(input),
      finish: (fileId) =>
        utilsRef.current.client.files.finishUpload.mutate({ fileId }),
      discard: (fileId) =>
        utilsRef.current.client.files.discardUpload.mutate({ fileId }),
      onChange: setState,
    });
    uploadsRef.current = uploads;
    uploads.load();
    const follow = ({ key }: StorageEvent) => {
      if (key === getAttachmentsKey(instanceId)) uploads.load();
    };
    const retryAll = () => uploads.retryAll();
    window.addEventListener("storage", follow);
    window.addEventListener("online", retryAll);
    return () => {
      window.removeEventListener("storage", follow);
      window.removeEventListener("online", retryAll);
      uploads.dispose();
      uploadsRef.current = null;
      setState(NOTHING);
    };
  }, [instanceId]);

  const add = useCallback((files: File[], options: { isPhoto: boolean }) => {
    if (files.length > 0) uploadsRef.current?.add(files, options);
  }, []);
  const retry = useCallback((id: string) => uploadsRef.current?.retry(id), []);
  const remove = useCallback(
    (id: string) => uploadsRef.current?.remove(id),
    [],
  );
  const clear = useCallback(() => uploadsRef.current?.clear(), []);
  const setProblem = useCallback(
    (problem: string) => uploadsRef.current?.setProblem(problem),
    [],
  );
  const hasAny = useCallback(
    () => instanceId !== "" && readAttachments(instanceId).length > 0,
    [instanceId],
  );

  const failed = state.items.filter((item) => item.state === "failed");
  const [firstFailed] = failed;
  const failure =
    failed.length > 1
      ? `${failed.length} files didn't upload. Tap them to try again.`
      : firstFailed &&
        `${firstFailed.name} didn't upload. Tap it to try again.`;

  return {
    items: state.items,
    problem: state.problem ?? failure ?? null,
    isUploading: state.items.some(
      (item) => item.state === "preparing" || item.state === "uploading",
    ),
    hasFailed: failed.length > 0,
    add,
    retry,
    remove,
    clear,
    setProblem,
    hasAny,
  };
}
