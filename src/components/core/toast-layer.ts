export const TOAST_LAYER_ID = "toast-layer";

/**
 * Keeps toasts clear of what is at the bottom of the screen. Pass the height
 * from the bottom edge in pixels, such as composer plus waiting bar plus
 * keyboard, or null to fall back to the safe area. It is set on the toaster
 * alone, so nothing else recalculates its styles.
 */
export function setToastInset(height: number | null) {
  const layer = document.getElementById(TOAST_LAYER_ID);
  if (height === null) layer?.style.removeProperty("--toast-inset");
  else layer?.style.setProperty("--toast-inset", `${height}px`);
}

const HOLD = "toasthold";

/**
 * Undo hides while it would be in the way, and its time stands still. What failed
 * stays visible, since that can't wait.
 */
export function setToastsHeld(isHeld: boolean) {
  const layer = document.getElementById(TOAST_LAYER_ID);
  if (!layer) return;
  layer.toggleAttribute("data-held", isHeld);
  layer.dispatchEvent(new Event(HOLD));
}

export function areToastsHeld(): boolean {
  const layer = document.getElementById(TOAST_LAYER_ID);
  return layer?.hasAttribute("data-held") ?? false;
}

export function onToastsHeld(listener: () => void): () => void {
  const layer = document.getElementById(TOAST_LAYER_ID);
  layer?.addEventListener(HOLD, listener);
  return () => layer?.removeEventListener(HOLD, listener);
}

/** For `onInteractOutside`: pressing a toast is no reason to close a dialog. */
export function keepOpenForToasts(event: Event) {
  const { target } = event;
  if (target instanceof Element && target.closest(`#${TOAST_LAYER_ID}`)) {
    event.preventDefault();
  }
}
