"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";
import dynamic from "next/dynamic";
import { useComposerUi } from "../store/use-composer-ui";

let loadedPanel: ComponentType | null = null;

const loadPanel = () =>
  import("./search-panel").then((module) => {
    loadedPanel = module.SearchPanel;
    return module.SearchPanel;
  });
const LazyPanel = dynamic(loadPanel, { ssr: false });

/** Fetches it ahead of the first tap. */
export function preloadSearch(): void {
  // Offline it can fail, and opening it asks again
  void loadPanel().catch(() => undefined);
}

/** `dynamic` suspends even for loaded code, which holds back the first opening. */
function SearchPanel() {
  const [LoadedPanel] = useState(() => loadedPanel);
  return LoadedPanel ? <LoadedPanel /> : <LazyPanel />;
}

/** Shown by `isSearchOpen` in useComposerUi. It covers the thread around it. */
export function SearchOverlay() {
  const isOpen = useComposerUi((state) => state.isSearchOpen);
  const placeRef = useRef<HTMLSpanElement>(null);

  // A second press gives the browser's own search.
  useEffect(() => {
    if (isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      const { key, metaKey, ctrlKey, shiftKey, altKey } = event;
      if (key.toLowerCase() !== "f" || shiftKey || altKey) return;
      if (metaKey === ctrlKey) return;
      // The thread is covered by another screen, or a dialog is open over it.
      const isCovered =
        placeRef.current?.closest("[inert], [aria-hidden='true']") !== null;
      if (isCovered) return;
      event.preventDefault();
      useComposerUi.setState({ isSearchOpen: true });
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  return (
    <>
      <span ref={placeRef} hidden />
      {isOpen && <SearchPanel />}
    </>
  );
}
