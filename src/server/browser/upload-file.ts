import type { ElementHandle } from "playwright-core";
import { db } from "~/server/clients/db";
import { FileError } from "~/server/files/file-error";
import { readFile } from "~/server/files/read-file";
import { withTimeout } from "~/server/with-timeout";
import {
  act,
  getAddress,
  requireSame,
  type OnStart,
  type Output,
} from "./act-on-page";
import { BrowserError } from "./browser-error";
import type { DescribedUpload, UploadInput } from "./browser-call.schema";
import { describeElement } from "./describe-element";
import { pointAt, sayDoing } from "./doing";
import { PRESS_LIMIT_MS, pressWhenReady } from "./press-when-ready";
import { requireOwnControl, withSession } from "./session-store";

/** For a button to ask for the file. */
const CHOOSER_MS = 5_000;
const NO_FILE = "There is no such file, or it was deleted.";

export async function describeUpload(
  key: string,
  { ref, fileId, thought }: UploadInput,
): Promise<DescribedUpload> {
  return withSession(key, { canCreate: false }, async (session) => {
    const file = await db.storedFile.findFirst({
      where: { id: fileId, instanceId: session.instanceId, status: "ready" },
      select: { name: true },
    });
    if (!file) throw new BrowserError(NO_FILE);
    return {
      ref,
      fileId,
      thought,
      page: getAddress(session),
      view: session.view,
      element: (await describeElement(session, ref)).text,
      fileName: file.name,
    };
  });
}

export function uploadFile(
  key: string,
  call: DescribedUpload,
  onStart: OnStart,
): Promise<Output> {
  return withSession(key, { canCreate: false }, async (session) => {
    const [element] = await requireSame(session, call, [
      { ref: call.ref, text: call.element },
    ]);
    if (!element) throw new BrowserError(NO_FILE);
    const file = await readFile(session.instanceId, call.fileId).catch(
      (error) => {
        if (error instanceof FileError) throw new BrowserError(error.message);
        throw error;
      },
    );
    const payload = {
      name: file.name,
      mimeType: file.mediaType,
      buffer: file.bytes,
    };
    sayDoing(session, call.thought);
    await pointAt(session, element.handle);
    onStart();
    return act(session, async (page) => {
      if (element.type === "file") {
        const field = element.handle as ElementHandle<Element>;
        requireOwnControl(session);
        await field.setInputFiles(payload);
        return;
      }
      // Most sites hide the field itself and show a button.
      const asking = page
        .waitForEvent("filechooser", { timeout: PRESS_LIMIT_MS + CHOOSER_MS })
        .catch(() => null);
      await pressWhenReady(session, page.getByRef(call.ref), {
        timeoutMs: PRESS_LIMIT_MS,
      });
      const chooser = await withTimeout(
        asking,
        CHOOSER_MS,
        "It asked for no file",
      ).catch(() => null);
      requireOwnControl(session);
      if (chooser) return chooser.setFiles(payload);
      const fields = page.locator("input[type=file]");
      if ((await fields.count()) !== 1) {
        throw new BrowserError(
          "Pressing that didn't ask for a file, so nothing was uploaded.",
        );
      }
      requireOwnControl(session);
      await fields.setInputFiles(payload);
    });
  });
}
