/** Smaller differences are browser bars, not a keyboard. */
const MIN_KEYBOARD_PX = 120;
/**
 * A keyboard that is reported later than this after the focus is up already, and
 * a movement then would only trail behind it.
 */
const LATE_MS = 250;
const EDITABLE =
  "textarea, select, [contenteditable='true'], input:not([type='checkbox'], [type='radio'], [type='button'], [type='submit'])";

/**
 * Keeps `shell` in the part of the screen that the keyboard leaves free. Browsers
 * that know `interactive-widget` shrink the page by themselves. The others lay
 * the keyboard over it and may shift it, so there the shell follows. It writes
 * to one element directly, because this runs on every frame of the keyboard.
 * `onMove` hears how far the lower edge went up, once it is there.
 */
export function followKeyboard(
  shell: HTMLElement,
  onMove: (distance: number) => void,
): () => void {
  const viewport = window.visualViewport;
  if (!viewport) return () => undefined;

  let fullWidth = window.innerWidth;
  let fullHeight = window.innerHeight;
  let focusedAt = -Infinity;
  let last = { bottom: 0, width: 0 };

  const update = () => {
    if (window.innerWidth !== fullWidth) {
      fullWidth = window.innerWidth;
      fullHeight = window.innerHeight;
    }
    fullHeight = Math.max(fullHeight, window.innerHeight);

    // Pinch zoom changes the same numbers, and nothing should move then
    const isZoomed = viewport.scale > 1.01;
    const isTyping = document.activeElement?.matches(EDITABLE) ?? false;
    const isOpen =
      isTyping && !isZoomed && fullHeight - viewport.height > MIN_KEYBOARD_PX;
    const isCovered =
      isOpen && window.innerHeight - viewport.height > MIN_KEYBOARD_PX;

    shell.style.height = isCovered ? `${viewport.height}px` : "";
    if (isCovered) {
      shell.style.setProperty("--shell-height", `${viewport.height}px`);
    } else shell.style.removeProperty("--shell-height");
    shell.style.transform =
      isCovered && viewport.offsetTop > 0
        ? `translateY(${viewport.offsetTop}px)`
        : "";
    if (isOpen) shell.dataset.keyboard = "open";
    else delete shell.dataset.keyboard;

    const { bottom } = shell.getBoundingClientRect();
    const distance = last.bottom - bottom;
    const isLate = distance > 0 && performance.now() - focusedAt > LATE_MS;
    const hasMoved =
      last.width === fullWidth &&
      !isZoomed &&
      Math.abs(distance) > MIN_KEYBOARD_PX;
    last = { bottom, width: fullWidth };
    if (hasMoved && !isLate) onMove(distance);
  };

  // Focus can move without the viewport changing, for example between fields
  const updateSoon = () => requestAnimationFrame(update);
  const noteFocus = () => (focusedAt = performance.now());
  document.addEventListener("focusin", noteFocus);
  viewport.addEventListener("resize", update);
  viewport.addEventListener("scroll", update);
  document.addEventListener("focusin", updateSoon);
  document.addEventListener("focusout", updateSoon);
  update();

  return () => {
    document.removeEventListener("focusin", noteFocus);
    viewport.removeEventListener("resize", update);
    viewport.removeEventListener("scroll", update);
    document.removeEventListener("focusin", updateSoon);
    document.removeEventListener("focusout", updateSoon);
  };
}
