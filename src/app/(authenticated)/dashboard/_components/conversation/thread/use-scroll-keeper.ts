"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { setStillness } from "../store/thread-signals";
import { ScrollKeeper, type ScrollState } from "./scroll-keeper";

/** Runs a ScrollKeeper on two elements and says how it stands. */
export function useScrollKeeper(onMove: () => void) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const keeperRef = useRef<ScrollKeeper>(null);
  const onMoveRef = useRef(onMove);
  const [state, setState] = useState<ScrollState>({
    isAtEnd: true,
    isNearTop: false,
  });

  useLayoutEffect(() => {
    onMoveRef.current = onMove;
  });

  // Before the layout effects of the first messages, which already use it.
  useLayoutEffect(() => {
    if (!scrollerRef.current || !contentRef.current) return;
    const keeper = new ScrollKeeper(
      scrollerRef.current,
      contentRef.current,
      (next) => {
        setState((last) =>
          last.isAtEnd === next.isAtEnd && last.isNearTop === next.isNearTop
            ? last
            : next,
        );
        onMoveRef.current();
      },
    );
    keeperRef.current = keeper;
    return () => {
      keeper.destroy();
      keeperRef.current = null;
    };
  }, []);

  useEffect(() => {
    setStillness(() => keeperRef.current?.whenStill() ?? Promise.resolve());
    return () => setStillness(null);
  }, []);

  return { scrollerRef, contentRef, keeperRef, ...state };
}
