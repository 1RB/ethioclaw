import { getShiftY } from "./drift";
import { hasReducedMotion, slideFrom, type Timing } from "./glide";

export const OLD_MS = 110;
/** What takes the place of the old comes once that is nearly gone. */
const NEW = { delay: 90, duration: 140 };

/** One part of a card that stays, goes or comes as a whole. */
const PART = "[data-card-part]";

export interface CardBefore {
  shell: HTMLElement;
  card: HTMLElement;
  /** Its edges as they were seen. */
  top: number;
  bottom: number;
  parts: Map<HTMLElement, DOMRect>;
}

/** A little longer than the way itself takes. */
const LAST_MS = 40;

/** What stands in for the surface of a card while its edges move apart. */
interface Surface {
  box: HTMLElement;
  face: HTMLElement;
}
const surfaces = new WeakMap<HTMLElement, Surface>();

export function readCard(shell: HTMLElement): CardBefore | null {
  const card = shell.querySelector<HTMLElement>("article");
  if (!card) return null;
  const surface = surfaces.get(card);
  const parts = card.querySelectorAll<HTMLElement>(PART);
  return {
    shell,
    card,
    top: (surface?.face ?? card).getBoundingClientRect().top,
    bottom: (surface?.box ?? card).getBoundingClientRect().bottom,
    parts: new Map(
      [...parts].map((part) => [part, part.getBoundingClientRect()]),
    ),
  };
}

const createPiece = (style: Partial<CSSStyleDeclaration>): HTMLElement => {
  const piece = document.createElement("div");
  Object.assign(piece.style, { position: "absolute", inset: "0" }, style);
  return piece;
};

/**
 * The surface in two halves: the upper one goes with the top edge, and the box
 * cuts it off at the bottom edge. So no height has to be animated.
 */
function createSurface(height: number): Surface {
  const line = "1px solid var(--border)";
  const round = "var(--radius-panel)";
  const box = createPiece({
    // Over the border of the card, and under what is in it
    inset: "-1px",
    zIndex: "-1",
    pointerEvents: "none",
    clipPath: `inset(-200vh 0 0 0 round 0 0 ${round} ${round})`,
  });
  box.inert = true;
  box.setAttribute("aria-hidden", "true");
  const face = createPiece({
    bottom: "auto",
    height: `${height}px`,
    border: line,
    borderBottom: "0",
    borderRadius: `${round} ${round} 0 0`,
    background: "var(--card)",
  });
  const lowerEdge = createPiece({
    border: line,
    borderTop: "0",
    borderRadius: `0 0 ${round} ${round}`,
    clipPath: `inset(calc(100% - ${round}) 0 0 0)`,
  });
  box.append(face, lowerEdge);
  return { box, face };
}

/**
 * Lets something that is gone from the page fade where it was, `top` and `left`
 * of what `box` has around it.
 */
export function fadeOld(
  gone: HTMLElement,
  box: HTMLElement,
  { width }: DOMRect,
  { top, left }: { top: number; left: number },
): HTMLElement {
  gone.removeAttribute("data-decide");
  gone.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
  const old = createPiece({
    inset: `${top}px auto auto ${left}px`,
    width: `${width}px`,
    display: "flow-root",
  });
  gone.style.margin = "0";
  old.append(gone);
  box.append(old);
  // Back on the page, those that brought it in would start over
  for (const animation of old.getAnimations({ subtree: true })) {
    animation.cancel();
  }
  old.animate(
    { opacity: [1, 0] },
    { duration: OLD_MS, easing: "ease-out", fill: "forwards" },
  );
  return old;
}

/** The parts that are gone from the page, where they were, for as long as they fade. */
function keepOldParts({ top, card, parts }: CardBefore, face: HTMLElement) {
  const { left } = card.getBoundingClientRect();
  for (const [part, rect] of parts) {
    if (part.isConnected) continue;
    // Inside of the border
    const place = { top: rect.top - top - 1, left: rect.left - left - 1 };
    fadeOld(part, face, rect, place);
  }
}

/**
 * Draws the way of a card from how it was to how it is now. It is measured here,
 * and starts with the function this returns.
 */
export function drawCard(before: CardBefore, timing: Timing): () => void {
  const { shell, card } = before;
  const now = card.getBoundingClientRect();
  const fromTop = before.top - now.top;
  const fromBottom = before.bottom - now.bottom;
  const ways = [...card.querySelectorAll<HTMLElement>(PART)].map((part) => {
    const { top } = part.getBoundingClientRect();
    const old = before.parts.get(part);
    return {
      part,
      isNew: !old,
      distance: old ? old.top - (top - getShiftY(part)) : fromBottom,
    };
  });
  const cat = shell.querySelector<HTMLElement>(".card-cat");
  const isHolding = cat?.matches(
    ':is([data-state="waiting"], [data-state="failed"]):not([data-arrival])',
  );

  return () => {
    for (const { part, isNew, distance } of ways) {
      slideFrom(part, distance, timing);
      if (!isNew) continue;
      part.animate(
        { opacity: [0, 1] },
        {
          ...NEW,
          // Nothing old fades then, so it would only be empty
          ...(hasReducedMotion() && { delay: 0 }),
          easing: "ease-out",
          fill: "backwards",
        },
      );
    }
    surfaces.get(card)?.box.remove();
    if (hasReducedMotion()) return;

    const surface = createSurface(now.height + Math.abs(fromTop - fromBottom));
    surfaces.set(card, surface);
    keepOldParts(before, surface.face);
    card.prepend(surface.box);
    card.dataset.moving = "";
    slideFrom(surface.box, fromBottom, timing);
    slideFrom(surface.face, fromTop - fromBottom, timing);
    if (cat) slideFrom(cat, fromTop, timing);
    // A slide makes one layer of it, and then its paws would be behind the card
    if (isHolding) cat?.style.setProperty("z-index", "2");

    setTimeout(() => {
      if (surfaces.get(card) !== surface) return;
      surfaces.delete(card);
      surface.box.remove();
      delete card.dataset.moving;
      cat?.style.removeProperty("z-index");
    }, timing.duration + LAST_MS);
  };
}
