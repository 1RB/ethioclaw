import type { ToolResultPart } from "ai";
import { claimPicture } from "~/server/browser/see-page";
import { toJsonValue } from "../../context/build-context";

type ModelOutput = ToolResultPart["output"];

/**
 * Holds the pictures of a run's calls for the model. They stay out of the outputs,
 * which are stored and shown.
 */
export function createPictureShelf(sessionKey: string) {
  const pictures = new Map<string, string>();
  return {
    /** Takes the picture that belongs to an output, and its id out of it. */
    put: (
      toolCallId: string,
      output: Record<string, unknown>,
    ): Record<string, unknown> => {
      const { pictureId, ...rest } = output;
      const picture = claimPicture(sessionKey, pictureId);
      if (picture) pictures.set(toolCallId, picture.toString("base64"));
      return rest;
    },
    toModelOutput: ({
      toolCallId,
      output,
    }: {
      toolCallId: string;
      output: unknown;
    }): ModelOutput => {
      const picture = pictures.get(toolCallId);
      const value = toJsonValue(output);
      if (!picture) return { type: "json", value };
      return {
        type: "content",
        value: [
          { type: "text", text: JSON.stringify(value) },
          { type: "image-data", data: picture, mediaType: "image/jpeg" },
        ],
      };
    },
  };
}
export type PictureShelf = ReturnType<typeof createPictureShelf>;
