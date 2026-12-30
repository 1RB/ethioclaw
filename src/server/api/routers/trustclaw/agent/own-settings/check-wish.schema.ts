import { z } from "zod";
import { ownSetting } from "../tools/change-settings.schema";

export const checkedWish = z.object({
  wanted: z
    .array(ownSetting)
    .describe("Only the changes they clearly want. Empty if none"),
});
