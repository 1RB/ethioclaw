"use client";

import { useEffect, useRef } from "react";

interface CloseWatcher extends EventTarget {
  destroy: () => void;
}

type WatcherWindow = Window & { CloseWatcher?: new () => CloseWatcher };

/** Lets Android's Back close something that has no address of its own. */
export function useCloseWatcher(isOpen: boolean, onClose: () => void): void {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const Watcher = (window as WatcherWindow).CloseWatcher;
    if (!isOpen || !Watcher) return;
    const watcher = new Watcher();
    watcher.addEventListener("close", () => onCloseRef.current());
    return () => watcher.destroy();
  }, [isOpen]);
}
