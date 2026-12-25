import { z } from "zod";

export const deleteCrewMemberInput = z.object({ id: z.string().min(1) });

export type DeleteCrewMemberInput = z.infer<typeof deleteCrewMemberInput>;
