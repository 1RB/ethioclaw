import { zodSchema } from "ai";
import type { Tool } from "ai";
import moment from "moment";
import { db } from "~/server/clients/db";
import { FileError } from "~/server/files/file-error";
import { drawImage } from "~/server/files/making/draw-image";
import { saveFile } from "~/server/files/save-file";
import type { AiBudget } from "../../../ai-limit/ai-budget";
import { DRAWING_PRICE } from "../../../ai-limit/model-prices";
import { createImageInput, type CreateImageInput } from "./create-image.schema";
import {
  orNotSent,
  toSentFile,
  type NotSent,
  type SentFile,
} from "./sent-file";

const MAX_A_DAY = 20;

export function createCreateImageTool(
  instanceId: string,
  budget: AiBudget,
): Tool<CreateImageInput, SentFile | NotSent> {
  return {
    description:
      "Draw a square picture from a description and show it to the user. For charts and exact text, make a pdf or an html file instead",
    inputSchema: zodSchema(createImageInput),
    execute: ({ prompt, name }) =>
      orNotSent(async () => {
        if (!budget.hasRoomForExtras) {
          throw new FileError(
            "No more pictures can be drawn today. The user's own API key doesn't cover that.",
          );
        }
        const drawn = await db.storedFile.count({
          where: {
            instanceId,
            isDrawn: true,
            createdAt: { gt: moment().subtract(1, "day").toDate() },
          },
        });
        if (drawn >= MAX_A_DAY) {
          throw new FileError(
            `${MAX_A_DAY} pictures a day can be drawn, and that many were.`,
          );
        }
        const bytes = await drawImage(prompt);
        if (!bytes) {
          throw new FileError("Drawing pictures isn't set up here.");
        }
        await budget.add(DRAWING_PRICE);
        return toSentFile(
          await saveFile(instanceId, {
            name: `${name.replace(/\.(jpe?g|png|webp)$/i, "")}.jpg`,
            mediaType: "image/jpeg",
            bytes,
            origin: "assistant",
            isDrawn: true,
          }),
        );
      }),
  };
}
