/**
 * Moves the focus to something that isn't a control, for as long as it stays
 * there. Left focusable, a tap on it would close a phone's keyboard.
 */
export function focusRegion(element: HTMLElement | null) {
  if (!element) return;
  element.tabIndex = -1;
  element.focus({ preventScroll: true });
  element.addEventListener("blur", () => element.removeAttribute("tabindex"), {
    once: true,
  });
}
