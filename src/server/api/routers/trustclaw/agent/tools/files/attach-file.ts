import { zodSchema } from "ai";
import type { Tool } from "ai";
import { createComposioClient } from "~/server/clients/composio";
import { FileError } from "~/server/files/file-error";
import { readFile } from "~/server/files/read-file";
import { attachFileInput, type AttachFileInput } from "./attach-file.schema";

type AttachFileOutput =
  | {
      attachment: { name: string; mimetype: string; s3key: string };
      note: string;
    }
  | { error: string };

/** Hands a stored file to the app tools, which take one only in this form. */
export function createAttachFileTool(
  instanceId: string,
): Tool<AttachFileInput, AttachFileOutput> {
  return {
    description:
      "Get a stored file ready for one app tool, such as an email with an attachment or an upload to Drive. Sends nothing by itself",
    inputSchema: zodSchema(attachFileInput),
    execute: async ({ fileId, toolSlug }) => {
      try {
        const { name, mediaType, bytes } = await readFile(instanceId, fileId);
        const composio = createComposioClient();
        const { toolkit } =
          await composio.tools.getRawComposioToolBySlug(toolSlug);
        if (!toolkit) throw new FileError("There is no such tool.");
        const attachment = await composio.files.upload({
          file: new File([new Uint8Array(bytes)], name, { type: mediaType }),
          toolSlug,
          toolkitSlug: toolkit.slug,
        });
        return {
          attachment,
          note: `Pass \`attachment\` exactly as it is as the file argument of ${toolSlug}. Nothing was sent yet.`,
        };
      } catch (error) {
        if (!(error instanceof FileError)) {
          console.error("[files] attaching failed:", error);
        }
        return {
          error:
            error instanceof FileError
              ? error.message
              : "The file couldn't be handed over. Check the slug of the tool, or try again.",
        };
      }
    },
  };
}
