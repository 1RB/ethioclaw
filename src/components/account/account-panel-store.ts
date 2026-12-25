import { useSyncExternalStore, type ComponentType } from "react";

export type AccountPanelMode = "register" | "sign_in";

export interface AccountPanelHandle {
  /** Shows the dialog and focuses its first field, both before it returns. */
  open: (mode: AccountPanelMode) => void;
  /** Moves it away. Resolves once it is gone. False if it wasn't open. */
  leave: () => Promise<boolean>;
}

export interface AccountPanelProps {
  /** Whether this app can send email. */
  canResetPassword: boolean;
  /** See `getHelloOrigin`. */
  helloOrigin: string | null;
}

let panel: ComponentType<AccountPanelProps> | null = null;
let handle: AccountPanelHandle | null = null;
let pendingMode: AccountPanelMode | null = null;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Has the host render this panel, closed. It is never taken back, because it
 * stays open while the page beneath it changes.
 */
export function registerAccountPanel(
  component: ComponentType<AccountPanelProps>,
): void {
  if (panel === component) return;
  panel = component;
  listeners.forEach((listener) => listener());
}

export function useRegisteredPanel(): ComponentType<AccountPanelProps> | null {
  return useSyncExternalStore(
    subscribe,
    () => panel,
    () => null,
  );
}

/** For the panel itself, in an effect. Returns the cleanup. */
export function setAccountPanelHandle(next: AccountPanelHandle): () => void {
  handle = next;
  // Not inside the effect, since opening renders the panel at once
  queueMicrotask(() => {
    if (handle !== next || !pendingMode) return;
    const mode = pendingMode;
    pendingMode = null;
    next.open(mode);
  });
  return () => {
    if (handle === next) handle = null;
  };
}

/**
 * Opens it. Call it straight in the handler of a tap, or phones don't bring up
 * the keyboard. If it isn't rendered yet, it opens as soon as it is. It shows
 * what `readFirstMessage` has, so save that first.
 */
export function openAccountPanel(mode: AccountPanelMode = "register"): void {
  if (handle) handle.open(mode);
  else pendingMode = mode;
}

/**
 * For the page that the sign-up leads to, once it has something to show. Set the
 * focus after it: closing a dialog leaves it on the page.
 */
export function leaveAccountPanel(): Promise<boolean> {
  pendingMode = null;
  return handle?.leave() ?? Promise.resolve(false);
}
