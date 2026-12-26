"use client";

import { useEffect, useRef } from "react";
import { useMediaQuery } from "~/components/core/use-media-query";
import { useShell } from "../../shell/shell-context";
import { useComposerUi } from "../store/use-composer-ui";
import { SearchPanel } from "./search-panel";

/**
 * Shown by `isSearchOpen` in useComposerUi. It covers the thread around it. Wide
 * screens show it in the sidebar instead.
 */
export function SearchOverlay() {
  const isOpen = useComposerUi((state) => state.isSearchOpen);
  const isWide = useMediaQuery("(min-width: 64rem)");
  const { isThreadCovered, closeAll } = useShell();
  const placeRef = useRef<HTMLSpanElement>(null);

  // A second press gives what the browser does with it.
  useEffect(() => {
    if (isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      const { key, metaKey, ctrlKey, shiftKey, altKey } = event;
      if (!["f", "k"].includes(key.toLowerCase()) || shiftKey || altKey) return;
      if (metaKey === ctrlKey) return;
      const hasDialog =
        placeRef.current?.closest("[aria-hidden='true']") !== null;
      // From a page of wide screens it leads back to the thread
      const canLeave = isWide && key.toLowerCase() === "k";
      if (hasDialog || (isThreadCovered && !canLeave)) return;
      if (isThreadCovered) closeAll();
      event.preventDefault();
      useComposerUi.setState({ isSearchOpen: true });
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [closeAll, isOpen, isThreadCovered, isWide]);

  return (
    <>
      <span ref={placeRef} hidden />
      {isOpen && !isWide && <SearchPanel />}
    </>
  );
}
