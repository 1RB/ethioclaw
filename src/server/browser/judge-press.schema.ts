import { z } from "zod";

export const pressEffect = z.object({
  effect: z.enum([
    "pays_or_orders",
    "deletes_or_ends",
    "moves_money",
    "reaches_other_people",
    "gives_access",
    "agrees_to_something",
    "none_of_these",
    "unclear",
  ]),
});
