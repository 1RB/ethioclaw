import { z } from "zod";
import { ianaTimezone } from "../trustclaw/updateSettings.schema";

export const setBriefScheduleInput = z.object({
  enabled: z.boolean(),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM"),
  weekdaysOnly: z.boolean(),
  timezone: ianaTimezone,
});

export type SetBriefScheduleInput = z.infer<typeof setBriefScheduleInput>;
