import { findBubble, getRestingRect } from "../actions/bubble-element";
import { onRowsShift } from "../store/thread-signals";
import { glide, GLIDE, hasReducedMotion } from "../thread/glide";

const SIDEWAYS_MS = 180;
const FADE_MS = 50;
/** Whatever happens, the real bubble is there by then. */
const MAX_MS = 600;
/** Part of the screen above which a copy would cover too much on its way. */
const MAX_HEIGHT = 0.4;
/** Not part of the quote above it. */
const OWN = ":not([data-quote] *)";

export interface Words {
  text: string;
  /** Of the first letter, halfway up its line. */
  x: number;
  y: number;
  width: number;
  style: Partial<CSSStyleDeclaration>;
}

/** Where the words stand in the field, or null if they can't leave it in one piece. */
export function measureWords(field: HTMLTextAreaElement): Words | null {
  const { value, scrollTop } = field;
  if (!value.trim() || /^\s/.test(value) || scrollTop > 0) return null;
  if (hasReducedMotion() || document.hidden) return null;
  const rect = field.getBoundingClientRect();
  const style = getComputedStyle(field);
  const [left, right] = [style.paddingLeft, style.paddingRight].map(parseFloat);
  return {
    text: value.trimEnd(),
    x: rect.left + (left ?? 0),
    y:
      rect.top +
      parseFloat(style.paddingTop) +
      parseFloat(style.lineHeight) / 2,
    width: rect.width - (left ?? 0) - (right ?? 0),
    style: {
      font: style.font,
      letterSpacing: style.letterSpacing,
      color: style.color,
    },
  };
}

/** The first letter of a bubble, halfway up its line. */
function findFirstLetter(bubble: HTMLElement) {
  const paragraph = bubble.querySelector(`p${OWN}`);
  if (!paragraph) return null;
  const range = document.createRange();
  range.selectNodeContents(paragraph);
  const [line] = range.getClientRects();
  return line && { x: line.left, y: line.top + line.height / 2 };
}

/**
 * Takes the words of a message from the field to its bubble in the thread. The
 * real bubble lies under the field at first, so a copy goes above both. It only
 * decorates: the message is in the thread already, and anything that gets in the
 * way ends the flight and shows it. `field` is the glass they leave.
 */
export function flyMessage(
  id: string,
  words: Words,
  field: HTMLElement | null,
): void {
  const bubble = findBubble({ messageId: id, bubbleKey: "" });
  const rows = bubble?.closest<HTMLElement>("[data-row]")?.parentElement;
  const scroller = bubble?.closest<HTMLElement>('[role="log"]');
  if (!bubble || !rows || !scroller) return;
  // The simple rise is for those: a photo, or a text cut short. A quote comes along
  if (bubble.querySelector(`button${OWN}, img${OWN}`)) return;

  const { transform } = getComputedStyle(rows);
  const drift = transform === "none" ? 0 : new DOMMatrix(transform).m42;
  // For good, or it would rise once more after landing
  bubble.style.animation = "none";
  const rect = getRestingRect(bubble);
  const letter = findFirstLetter(bubble);
  if (!letter || rect.height > MAX_HEIGHT * scroller.clientHeight) {
    bubble.style.animation = "";
    return;
  }
  const top = rect.top - drift;

  const layer = document.createElement("div");
  layer.inert = true;
  layer.setAttribute("aria-hidden", "true");
  Object.assign(layer.style, {
    position: "fixed",
    left: `${rect.left}px`,
    top: `${top}px`,
    width: `${rect.width}px`,
    zIndex: "30",
    pointerEvents: "none",
  });
  const inner = document.createElement("div");
  const copy = bubble.cloneNode(true) as HTMLElement;
  for (const node of [copy, ...copy.querySelectorAll<HTMLElement>("*")]) {
    delete node.dataset.bubble;
    delete node.dataset.messageId;
  }
  Object.assign(copy.style, {
    animation: "none",
    width: `${rect.width}px`,
    maxWidth: "none",
  });
  const text = document.createElement("div");
  text.textContent = words.text;
  Object.assign(text.style, words.style, {
    position: "absolute",
    left: `${letter.x - rect.left}px`,
    top: `${letter.y - rect.top}px`,
    // Its first line around the first letter
    marginTop: "-0.5lh",
    width: `${words.width}px`,
    whiteSpace: "pre-wrap",
    overflowWrap: "break-word",
  });
  inner.append(copy, text);
  layer.append(inner);

  let shifted = 0;
  const stopListening = onRowsShift((distance) => {
    shifted -= distance;
    layer.style.top = `${top + shifted}px`;
    glide(layer, distance);
  });
  const timer = setTimeout(land, MAX_MS);
  function land() {
    clearTimeout(timer);
    stopListening();
    scroller?.removeEventListener("touchstart", land);
    scroller?.removeEventListener("wheel", land);
    document.removeEventListener("visibilitychange", land);
    if (bubble) bubble.style.visibility = "";
    layer.remove();
  }
  scroller.addEventListener("touchstart", land, { passive: true });
  scroller.addEventListener("wheel", land, { passive: true });
  document.addEventListener("visibilitychange", land);

  try {
    document.body.append(layer);
    const { easing } = GLIDE;
    const flight = layer.animate(
      {
        transform: [
          `translateY(${words.y - letter.y + drift}px)`,
          "translateY(0)",
        ],
      },
      { ...GLIDE, composite: "add" },
    );
    inner.animate(
      { transform: [`translateX(${words.x - letter.x}px)`, "none"] },
      { duration: SIDEWAYS_MS, easing },
    );
    copy.animate({ opacity: [0, 1] }, FADE_MS);
    text.animate({ opacity: [1, 0] }, { duration: FADE_MS, fill: "forwards" });
    bubble.style.visibility = "hidden";
    // The placeholder comes once the words have left its place
    field?.setAttribute("data-leaving", "");
    setTimeout(() => field?.removeAttribute("data-leaving"), FADE_MS);
    flight.onfinish = land;
    flight.oncancel = land;
  } catch {
    land();
  }
}
