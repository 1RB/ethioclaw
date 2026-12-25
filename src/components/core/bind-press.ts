/** A tap can be over before anything was drawn, and would then show nothing. */
const MIN_MS = 80;
/** Further than this, a finger isn't tapping any more. */
const TOLERANCE = 10;

const PRESSABLE = ".press, [data-press]";

function isOff(element: HTMLElement): boolean {
  return (
    element.matches(":disabled") ||
    element.getAttribute("aria-disabled") === "true"
  );
}

interface Press {
  element: HTMLElement;
  pointerId: number;
  isMouse: boolean;
  x: number;
  y: number;
  at: number;
}

/**
 * Sets `data-pressed` on what is pressed, for as long as letting go would count.
 * It comes with the finger. With `:active`, phones wait to see whether it is a
 * scroll, and leave a quick tap without an answer.
 */
export function bindPress(root: Document): () => void {
  let press: Press | null = null;

  const show = ({ element }: Press) => (element.dataset.pressed = "");
  const hide = ({ element, at }: Press) => {
    const left = at + MIN_MS - performance.now();
    if (left <= 0) {
      delete element.dataset.pressed;
      return;
    }
    setTimeout(() => {
      // It may have been pressed again meanwhile
      if (press?.element !== element) delete element.dataset.pressed;
    }, left);
  };

  const handleDown = (event: PointerEvent) => {
    const { target, pointerId, pointerType, button, clientX, clientY } = event;
    if (press || button !== 0 || !(target instanceof Element)) return;
    const element = target.closest<HTMLElement>(PRESSABLE);
    if (!element || isOff(element)) return;
    press = {
      element,
      pointerId,
      isMouse: pointerType === "mouse",
      x: clientX,
      y: clientY,
      at: performance.now(),
    };
    show(press);
  };

  const handleMove = ({ pointerId, clientX, clientY }: PointerEvent) => {
    if (press?.pointerId !== pointerId) return;
    if (!press.isMouse) {
      const moved = Math.hypot(clientX - press.x, clientY - press.y);
      if (moved > TOLERANCE) end();
      return;
    }
    // A mouse can come back before it lets go
    const under = root.elementFromPoint(clientX, clientY);
    if (press.element.contains(under)) show(press);
    else delete press.element.dataset.pressed;
  };

  const end = () => {
    if (!press) return;
    const last = press;
    press = null;
    hide(last);
  };
  const handleEnd = ({ pointerId }: PointerEvent) => {
    if (press?.pointerId === pointerId) end();
  };

  const options = { capture: true, passive: true };
  root.addEventListener("pointerdown", handleDown, options);
  root.addEventListener("pointermove", handleMove, options);
  root.addEventListener("pointerup", handleEnd, options);
  root.addEventListener("pointercancel", handleEnd, options);
  // A long press can end without a word, such as for a link's own menu
  root.addEventListener("contextmenu", end, options);
  window.addEventListener("blur", end);
  return () => {
    end();
    root.removeEventListener("pointerdown", handleDown, options);
    root.removeEventListener("pointermove", handleMove, options);
    root.removeEventListener("pointerup", handleEnd, options);
    root.removeEventListener("pointercancel", handleEnd, options);
    root.removeEventListener("contextmenu", end, options);
    window.removeEventListener("blur", end);
  };
}
