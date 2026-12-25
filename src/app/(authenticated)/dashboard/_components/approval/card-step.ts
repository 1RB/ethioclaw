/**
 * How far an undecided request is:
 *
 * - `waiting`: for a yes or no
 * - `editing`: its texts are being changed
 * - `sending`: the yes is on its way
 * - `skipping`: the no is on its way
 *
 * From the last two it comes back to one of the others if that fails.
 */
export type CardStep = "waiting" | "editing" | "sending" | "skipping";
