import type { ElementHandle } from "playwright-core";
import { db } from "~/server/clients/db";
import { FileError } from "~/server/files/file-error";
import { readFile } from "~/server/files/read-file";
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
import { withSession } from "./session-store";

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
        await field.setInputFiles(payload);
        return;
      }
      // Most sites hide the field itself and show a button.
      const [chooser] = await Promise.all([
        page
          .waitForEvent("filechooser", { timeout: CHOOSER_MS })
          .catch(() => null),
        page.getByRef(call.ref).click(),
      ]);
      if (chooser) return chooser.setFiles(payload);
      const fields = page.locator("input[type=file]");
      if ((await fields.count()) !== 1) {
        throw new BrowserError(
          "Pressing that didn't ask for a file, so nothing was uploaded.",
        );
      }
      await fields.setInputFiles(payload);
    });
  });
}
