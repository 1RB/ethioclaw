import { GLIDE, hasReducedMotion } from "../thread/glide";
import { getRestingRect } from "./bubble-element";

const FADE_MS = 150;
/** In px. */
const UNSEEN = 0.5;

const hiddenBy = new Map<HTMLElement, number>();

/**
 * Hides a bubble while a copy stands in for it. Returns what shows it again. It
 * can still be pressed, so nobody has to wait for the copy to be back.
 */
export function hideBubble(bubble: HTMLElement): () => void {
  hiddenBy.set(bubble, (hiddenBy.get(bubble) ?? 0) + 1);
  bubble.style.opacity = "0";
  let isOver = false;
  return () => {
    if (isOver) return;
    isOver = true;
    const left = (hiddenBy.get(bubble) ?? 1) - 1;
    if (left > 0) {
      hiddenBy.set(bubble, left);
      return;
    }
    hiddenBy.delete(bubble);
    bubble.style.removeProperty("opacity");
  };
}

/** Where a bubble will be once the rows around it stand still. */
function getFinalRect(bubble: HTMLElement): DOMRect {
  const rect = getRestingRect(bubble);
  const rows = bubble.closest<HTMLElement>("[data-row]")?.parentElement;
  const { transform } = rows ? getComputedStyle(rows) : { transform: "none" };
  const drift = transform === "none" ? 0 : new DOMMatrixReadOnly(transform).m42;
  return new DOMRect(rect.x, rect.y - drift, rect.width, rect.height);
}

/** Lets the lifted copy go back to its bubble, and then be it again. */
function putBack(
  lifted: HTMLElement,
  bubble: HTMLElement,
  around: HTMLElement[],
  end: () => void,
) {
  const from = lifted.getBoundingClientRect();
  const { translate: now, scale } = getComputedStyle(lifted);
  const to = getFinalRect(bubble);
  const [, y = "0"] = now.split(" ");
  const top = parseFloat(lifted.style.top);
  const isCut = lifted.hasAttribute("data-cut");
  const isInSight = to.bottom > 0 && to.top < window.innerHeight;
  if (hasReducedMotion() || isCut || !isInSight || from.width === 0) {
    end();
    return;
  }
  const timing = { ...GLIDE, fill: "forwards" } as const;
  const translate = [`0 ${parseFloat(y)}px`, `0 ${to.top - top}px`];
  const way = lifted.animate({ translate, scale: [scale, "1"] }, timing);
  // What stood around it goes along while it fades
  around.forEach((part) => part.animate({ translate }, timing));
  way.oncancel = end;
  // The last of it is too little to see, and the bubble is needed for what
  // happens on it next, such as a reaction
  const distance = Math.abs(to.top - from.top);
  const unseen = Math.min(1, UNSEEN / Math.max(distance, 1)) ** 0.25;
  setTimeout(end, Math.max(FADE_MS, GLIDE.duration * (1 - unseen)));
}

/**
 * Fades out copies of something that is being removed. The real thing is gone at
 * once, so it holds neither focus nor presses while it fades, and can come back
 * at any moment. The lifted copy of a bubble returns to it instead. For a reply
 * the field has a copy of its own, and this one is gone at once.
 */
export function leaveBehind(
  elements: HTMLElement[],
  bubble: HTMLElement | null,
  { isReply = false } = {},
): void {
  const box = document.createElement("div");
  box.inert = true;
  box.setAttribute("aria-hidden", "true");
  Object.assign(box.style, {
    position: "fixed",
    inset: "0",
    zIndex: "50",
    pointerEvents: "none",
  });

  const fading: HTMLElement[] = [];
  const around: HTMLElement[] = [];
  let lifted: HTMLElement | null = null;
  for (const element of elements) {
    const copy = element.cloneNode(true) as HTMLElement;
    const moving = element.querySelectorAll<HTMLElement>("[data-part]");
    const parts = copy.querySelectorAll<HTMLElement>("[data-part]");
    parts.forEach((part, i) => {
      const from = moving[i];
      if (!from) return;
      // Where it is right now, also halfway through opening.
      const { translate, scale, opacity } = getComputedStyle(from);
      Object.assign(part.style, { translate, scale, opacity });
      part.style.transition = "none";
      if (part.dataset.part === "lifted") lifted = part;
      else around.push(part);
    });
    copy.style.transition = "none";
    copy.style.opacity = getComputedStyle(element).opacity;
    if (parts.length === 0) fading.push(copy);
    box.append(copy);
  }

  // What goes on to the field passes in front of it
  const composer = isReply && document.querySelector("[data-composer]");
  if (composer) {
    box.style.zIndex = "20";
    composer.before(box);
  } else document.body.append(box);
  for (const part of [...fading, ...around]) {
    part.animate(
      { opacity: [part.style.opacity, "0"] },
      { duration: FADE_MS, easing: "ease-out", fill: "forwards" },
    );
  }

  const copy = lifted as HTMLElement | null;
  if (!copy || !bubble) {
    copy?.remove();
    setTimeout(() => box.remove(), FADE_MS);
    return;
  }
  const show = hideBubble(bubble);
  const end = () => {
    show();
    copy.remove();
    removeEventListeners();
  };
  // Whoever scrolls takes the bubble along, and the copy would stay behind
  const removeEventListeners = () => {
    document.removeEventListener("touchmove", end, true);
    document.removeEventListener("wheel", end, true);
  };
  document.addEventListener("touchmove", end, true);
  document.addEventListener("wheel", end, true);
  // By the next frame a reaction may have changed where the bubble stands
  requestAnimationFrame(() => {
    if (bubble.isConnected) putBack(copy, bubble, around, end);
    else end();
  });
  setTimeout(
    () => {
      end();
      box.remove();
    },
    GLIDE.duration + 2 * FADE_MS,
  );
}
