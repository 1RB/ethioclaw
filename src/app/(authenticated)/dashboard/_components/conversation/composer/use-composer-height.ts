"use client";

import { useLayoutEffect, type RefObject } from "react";
import { setToastInset } from "~/components/core/toast-layer";
import { KEYBOARD_MOVE, type KeyboardMove } from "../../shell/keyboard-move";
import { letRoomGlide, settleThread } from "../store/thread-signals";
import { glide } from "../thread/glide";

export function syncComposerHeight(composer: HTMLElement): void {
  composer.parentElement?.style.setProperty(
    "--composer",
    `${composer.offsetHeight}px`,
  );
}

/**
 * Keeps toasts above the composer, and tells the thread beneath how much of it
 * is covered, before that is painted. When the keyboard comes or goes, both glide
 * to their new place.
 */
export function useComposerHeight(ref: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    const composer = ref.current;
    if (!composer) return;
    const update = () => {
      syncComposerHeight(composer);
      const { top } = composer.getBoundingClientRect();
      setToastInset(Math.max(0, Math.round(window.innerHeight - top)));
    };
    update();
    const observer = new ResizeObserver(() => {
      update();
      // A thread lower than the screen keeps its size, and wouldn't notice
      settleThread();
    });
    observer.observe(composer);
    const view = window.visualViewport;
    view?.addEventListener("resize", update);
    window.addEventListener("resize", update);
    const shell = composer.closest<HTMLElement>("[data-shell]");
    const handleKeyboard = (event: Event) => {
      letRoomGlide();
      glide(composer, (event as KeyboardMove).detail);
    };
    shell?.addEventListener(KEYBOARD_MOVE, handleKeyboard);
    return () => {
      observer.disconnect();
      view?.removeEventListener("resize", update);
      window.removeEventListener("resize", update);
      shell?.removeEventListener(KEYBOARD_MOVE, handleKeyboard);
      setToastInset(null);
    };
  }, [ref]);
}
