/** What a list of messages does when a card in it gets another height. */
export interface CardStage {
  /** Where the list is seen. */
  view: HTMLElement;
  /**
   * Puts the list in place, without drawing the way there. With `answered` the
   * person caused it, and the bottom edge of that card stays where it was seen.
   */
  place: (answered: { card: HTMLElement; bottom: number } | null) => void;
}

const stages = new WeakMap<Element, CardStage>();

/** `list` is what holds the messages. */
export function setCardStage(list: Element, stage: CardStage): () => void {
  stages.set(list, stage);
  return () => stages.delete(list);
}

export function findCardStage(
  element: Element,
): { list: Element; stage: CardStage } | null {
  for (let list: Element | null = element; list; list = list.parentElement) {
    const stage = stages.get(list);
    if (stage) return { list, stage };
  }
  return null;
}
