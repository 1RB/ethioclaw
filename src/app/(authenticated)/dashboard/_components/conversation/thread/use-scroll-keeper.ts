"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { setSettle, setStillness } from "../store/thread-signals";
import { setCardStage } from "./card-stage";
import { ScrollKeeper, type ScrollState } from "./scroll-keeper";

/** Runs a ScrollKeeper on the elements of the thread and says how it stands. */
export function useScrollKeeper(onMove: () => void) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const rowsRef = useRef<HTMLDivElement>(null);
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
    if (!scrollerRef.current || !contentRef.current || !rowsRef.current) return;
    const keeper = new ScrollKeeper(
      scrollerRef.current,
      contentRef.current,
      rowsRef.current,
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
    const removeStage = setCardStage(rowsRef.current, {
      view: scrollerRef.current,
      place: keeper.placeCard,
    });
    return () => {
      removeStage();
      keeper.destroy();
      keeperRef.current = null;
    };
  }, []);

  useEffect(() => {
    setStillness(() => keeperRef.current?.whenStill() ?? Promise.resolve());
    setSettle(() => keeperRef.current?.keep());
    return () => {
      setStillness(null);
      setSettle(null);
    };
  }, []);

  return { scrollerRef, contentRef, rowsRef, keeperRef, ...state };
}
