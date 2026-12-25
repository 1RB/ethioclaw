/**
 * What the cat is doing on a card.
 * - `waiting`: a paw and a claw on the card, until the person answers
 * - `letting-go`: the answer is given, it takes the paw off and looks pleased
 * - `backing-off`: the person changes something, it takes the paw off and looks down
 * - `stepping-back`: the answer is no, it takes the paw off and makes nothing of it
 * - `gone`: it slips behind the card and takes no room anymore
 */
export type CatState =
  | "waiting"
  | "letting-go"
  | "backing-off"
  | "stepping-back"
  | "gone";
