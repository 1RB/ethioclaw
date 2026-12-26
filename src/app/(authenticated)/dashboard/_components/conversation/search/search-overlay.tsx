"use client";

import { useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import { useMediaQuery } from "~/components/core/use-media-query";
import { useComposerUi } from "../store/use-composer-ui";

const SearchPanel = dynamic(
  () => import("./search-panel").then((module) => module.SearchPanel),
  { ssr: false },
);

/**
 * Shown by `isSearchOpen` in useComposerUi. It covers the thread around it. Wide
 * screens show it in the sidebar instead.
 */
export function SearchOverlay() {
  const isOpen = useComposerUi((state) => state.isSearchOpen);
  const isWide = useMediaQuery("(min-width: 64rem)");
  const placeRef = useRef<HTMLSpanElement>(null);

  // A second press gives what the browser does with it.
  useEffect(() => {
    if (isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      const { key, metaKey, ctrlKey, shiftKey, altKey } = event;
      if (!["f", "k"].includes(key.toLowerCase()) || shiftKey || altKey) return;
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
      {isOpen && !isWide && <SearchPanel />}
    </>
  );
}
