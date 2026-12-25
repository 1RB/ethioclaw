import { z } from "zod";

/**
 * What a call did to the outside world, decided when it ran and stored with it.
 * A call without one counts as a change.
 */
export const toolEffect = z.enum(["read", "held", "skipped", "change"]);

export type ToolEffect = z.infer<typeof toolEffect>;
