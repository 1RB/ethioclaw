import { z } from "zod";
import { ALLOWED_MODELS } from "./createInstance.schema";

export const ianaTimezone = z
  .string()
  .refine(
    (tz) => {
      try {
        Intl.DateTimeFormat(undefined, { timeZone: tz });
        return true;
      } catch {
        return false;
      }
    },
    { message: "Invalid IANA timezone" },
  );

export const updateSettingsInput = z.object({
  anthropicModel: z.enum(ALLOWED_MODELS).optional(),
  timezone: ianaTimezone.optional(),
  approvalMode: z.enum(["ask", "auto"]).optional(),
});

export type UpdateSettingsInput = z.infer<typeof updateSettingsInput>;
