"use client";

import { useCallback, useLayoutEffect, useRef, type RefObject } from "react";
import { isCardAboutToMove } from "~/app/(authenticated)/dashboard/_components/conversation/thread/card-move";
import { setCardStage } from "~/app/(authenticated)/dashboard/_components/conversation/thread/card-stage";
import { glide } from "~/app/(authenticated)/dashboard/_components/conversation/thread/glide";

/**
 * Keeps the end of the thread in view. What was there glides to its new place on
 * the app's clock, and a second message can come in the middle of the first.
 */
export function useGlide(
  scrollerRef: RefObject<HTMLElement | null>,
  listRef: RefObject<HTMLElement | null>,
) {
  const heightRef = useRef<number | null>(null);

  const toEnd = useCallback(
    (isGliding: boolean) => {
      const [scroller, list] = [scrollerRef.current, listRef.current];
      if (!scroller || !list) return;
      const height = list.offsetHeight;
      const grown = heightRef.current === null ? 0 : height - heightRef.current;
      heightRef.current = height;
      if (grown === 0) return;
      // The scroller is reversed, so 0 is its end.
      scroller.scrollTop = 0;
      if (isGliding) glide(list, grown);
    },
    [scrollerRef, listRef],
  );

  // After every render: only a change in height does anything.
  useLayoutEffect(() => {
    if (!isCardAboutToMove()) toEnd(true);
  });

  useLayoutEffect(() => {
    const [view, list] = [scrollerRef.current, listRef.current];
    if (!view || !list) return;
    // The end is where an answered card stays, as below it nothing changes
    return setCardStage(list, { view, place: (answered) => toEnd(!answered) });
  }, [scrollerRef, listRef, toEnd]);
}
