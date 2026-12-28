export type CatAct =
  | "listening"
  | "reading"
  | "searching"
  | "working"
  | "asking"
  | "done"
  | "problem"
  | "private"
  | "asleep";

/** What the cat should be doing, and how long that has to stay so before it moves. */
export interface CatCue {
  act: CatAct | null;
  afterMs: number;
}
