import type { z } from "zod";
import { disconnectAllOutput } from "../toolkits/disconnectAll.schema";

export const deleteInstanceOutput = disconnectAllOutput;
export type DeleteInstanceOutput = z.infer<typeof deleteInstanceOutput>;
