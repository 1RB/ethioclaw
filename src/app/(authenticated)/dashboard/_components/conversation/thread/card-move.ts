import { noteCardMove } from "../store/thread-signals";
import {
  drawCard,
  fadeOld,
  OLD_MS,
  readCard,
  type CardBefore,
} from "./draw-card";
import { findCardStage, type CardStage } from "./card-stage";
import { getShiftY } from "./drift";
import { getCloseTiming, GLIDE, slideFrom } from "./glide";

const SHELL = "[data-card-shell]";

interface CardMove {
  list: Element | null;
  stage: CardStage | null;
  /** Where everything around the cards was seen. */
  rects: Map<HTMLElement, DOMRect>;
  cards: Array<CardBefore & { isAnswer: boolean }>;
}

/** Between the last look at the old page and the new one being in place. */
let current: CardMove | null = null;

/** Whether the thread is about to be put in place together with a card. */
export const isCardAboutToMove = (): boolean => current !== null;

/** What moves in one piece. Of another card that is the card, without its cat. */
function* getPieces(element: Element): Generator<HTMLElement> {
  if (!(element instanceof HTMLElement)) return;
  if (element.matches(SHELL)) {
    const card = element.querySelector<HTMLElement>("article");
    if (card) yield card;
  } else if (element.querySelector(SHELL)) {
    for (const child of element.children) yield* getPieces(child);
  } else yield element;
}

/** Everything around `shell`, from it outwards, as far as it can come into sight. */
function* getSurroundings(
  shell: Element,
  { list, stage }: Pick<CardMove, "list" | "stage">,
): Generator<HTMLElement> {
  if (!list || !stage) return;
  const { top, height } = stage.view.getBoundingClientRect();
  // The card can give way by all of its own height, which may be several screens
  const reach = height + shell.getBoundingClientRect().height;
  for (
    let inner = shell;
    inner !== list && inner.parentElement;
    inner = inner.parentElement
  ) {
    for (const way of [
      "previousElementSibling",
      "nextElementSibling",
    ] as const) {
      for (let next = inner[way]; next; next = next[way]) {
        const rect = next.getBoundingClientRect();
        if (rect.bottom < top - reach || rect.top > top + height + reach) break;
        yield* getPieces(next);
      }
    }
  }
}

/**
 * Call it right before a card changes its height. It reads where everything is,
 * and `finishCardMove` then lets it all go from there to its new place.
 * `isAnswer` is for what the person did to it.
 */
export function startCardMove(shell: HTMLElement, isAnswer: boolean): void {
  if (!current) {
    const { list, stage } = findCardStage(shell) ?? { list: null, stage: null };
    current = { list, stage, rects: new Map(), cards: [] };
    for (const piece of getSurroundings(shell, current)) {
      current.rects.set(piece, piece.getBoundingClientRect());
    }
  }
  const card = readCard(shell);
  if (card) current.cards.push({ ...card, isAnswer });
}

/** Once the page has changed, and before it is painted. */
export function finishCardMove(): void {
  const move = current;
  current = null;
  if (!move) return;
  const cards = move.cards.filter(({ card }) => card.isConnected);
  const answered = cards.find(({ isAnswer }) => isAnswer);
  move.stage?.place(answered ?? null);

  const timing = answered ? getCloseTiming() : GLIDE;
  if (answered) noteCardMove(timing.duration);
  const [first] = cards;
  if (!first) return;
  const own = new Set(cards.map(({ card }) => card));
  // All is read before anything is written
  const ways = [...getSurroundings(first.shell, move)].flatMap((piece) => {
    const before = move.rects.get(piece)?.top;
    if (before === undefined || own.has(piece)) return [];
    const now = piece.getBoundingClientRect().top - getShiftY(piece);
    return [{ piece, distance: before - now }];
  });
  const draw = cards.map((card) => drawCard(card, timing));
  for (const { piece, distance } of ways) slideFrom(piece, distance, timing);
  draw.forEach((start) => start());
  fadeGone(move);
}

/** Lets the words that only made sense with the buttons go along with these. */
function fadeGone({ list, stage, rects }: CardMove): void {
  const page = list?.parentElement;
  if (!page || !stage) return;
  const gone = [...rects].filter(
    ([piece, { height }]) => !piece.isConnected && height > 0,
  );
  if (gone.length === 0) return;
  const box = document.createElement("div");
  Object.assign(box.style, { position: "absolute", inset: "0 auto auto 0" });
  box.style.pointerEvents = "none";
  box.inert = true;
  box.setAttribute("aria-hidden", "true");
  page.append(box);
  const { top, left } = box.getBoundingClientRect();
  for (const [piece, rect] of gone) {
    fadeOld(piece, box, rect, { top: rect.top - top, left: rect.left - left });
  }
  setTimeout(() => box.remove(), OLD_MS);
}
