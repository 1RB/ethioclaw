"use client";

import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { CatEngine } from "./cat-engine";
import { TO_STATE, type Moves } from "./cat-moves";
import { getBarWidth, POSES, RESTING, SLIPPED } from "./cat-pose";
import { BODY_HEIGHT } from "./cat-size";
import type { CatState } from "./cat-state";
import { getEntrance } from "./get-entrance";
import { isPersonBusy } from "./person-activity";
import { useBlink } from "./use-blink";

const FADE_MS = 120;
/** The cat is behind the card by then, with ears and all. */
const GONE_MS = 240;

interface CatRefs {
  rootRef: RefObject<HTMLDivElement | null>;
  bodyRef: RefObject<HTMLDivElement | null>;
  sentenceRef: RefObject<HTMLParagraphElement | null>;
  /** Cuts the cat off at the card's top edge and at the edge of the screen. */
  windowRef?: RefObject<HTMLDivElement | null>;
}

interface UseCatOptions {
  /** Left out where there is no card to hold. */
  state?: CatState;
  sentence: string;
  hasEntrance?: boolean;
  /** Blinks now and then while it waits. */
  hasBlink?: boolean;
  onGone?: () => void;
}

const getPose = (state?: CatState) => (state ? POSES[state] : RESTING);

/** How long the body is in the drawing, and how much larger than that it is shown. */
function measure(body: HTMLElement): { width: number; scale: number } {
  const height = parseFloat(getComputedStyle(body).height);
  const scale = height > 0 ? height / BODY_HEIGHT : 1;
  return { width: body.offsetWidth / scale, scale };
}

const hasReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const fadeIn = (element: HTMLElement | null, delay = 0) =>
  element?.animate(
    { opacity: [0, 1] },
    { duration: FADE_MS, delay, easing: "ease-out", fill: "backwards" },
  );

/** Moves the drawing along with the state and the sentence it is given. */
export function useCat(
  { rootRef, bodyRef, sentenceRef, windowRef }: CatRefs,
  { state, sentence, hasEntrance, hasBlink = false, onGone }: UseCatOptions,
): void {
  const engineRef = useRef<CatEngine | null>(null);
  const firstRef = useRef({ state, hasEntrance });
  const shownRef = useRef({ state, sentence, width: 0 });
  const onGoneRef = useRef(onGone);
  useEffect(() => {
    onGoneRef.current = onGone;
  });

  useLayoutEffect(() => {
    const [root, body] = [rootRef.current, bodyRef.current];
    if (!root || !body) return;
    const first = firstRef.current;
    const engine = new CatEngine(root, getPose(first.state));
    engineRef.current = engine;
    const { width, scale } = measure(body);
    shownRef.current.width = width;
    engine.setSize(getBarWidth(width), scale);

    const frame = windowRef?.current;
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (first.hasEntrance && !document.hidden) {
      if (hasReducedMotion() || isPersonBusy()) {
        fadeIn(root);
      } else {
        const { from, moves, reach } = getEntrance(root, body, scale);
        engine.snap(from);
        frame?.style.setProperty("--reach", `${reach}px`);
        const duration = engine.go(moves);
        fadeIn(sentenceRef.current, 90);
        timer = setTimeout(
          () => frame?.style.removeProperty("--reach"),
          duration,
        );
      }
    }
    return () => {
      clearTimeout(timer);
      frame?.style.removeProperty("--reach");
      engine.snap(getPose(shownRef.current.state));
      engineRef.current = null;
    };
  }, [rootRef, bodyRef, sentenceRef, windowRef]);

  useLayoutEffect(() => {
    const [root, body, engine] = [
      rootRef.current,
      bodyRef.current,
      engineRef.current,
    ];
    const shown = shownRef.current;
    const hasNewState = shown.state !== state;
    const hasNewSentence = shown.sentence !== sentence;
    if (!root || !body || !engine || !(hasNewState || hasNewSentence)) return;
    const { width, scale } = measure(body);
    const shorter = shown.width - width;
    shownRef.current = { state, sentence, width };
    engine.setSize(getBarWidth(width), scale);
    if (hasNewSentence) fadeIn(sentenceRef.current, 30);

    if (hasReducedMotion()) {
      engine.snap({ ...getPose(state), stretch: 0 });
      return;
    }
    const moves: Moves = hasNewState && state ? { ...TO_STATE[state] } : {};
    if (shorter !== 0) {
      engine.shift("stretch", shorter);
      moves.stretch = { to: 0, stiffness: 30, damping: 0.95 };
    }
    // Its room went in this frame, so it is down to its ears in the same one
    if (hasNewState && state === "gone") engine.shift("duck", SLIPPED);
    engine.go(moves);
  }, [rootRef, bodyRef, sentenceRef, state, sentence]);

  // Behind the card, or faded out
  useEffect(() => {
    const root = rootRef.current;
    if (!root || state !== "gone") return;
    const fade = hasReducedMotion()
      ? root.animate(
          { opacity: [1, 0] },
          { duration: FADE_MS, easing: "ease-out", fill: "forwards" },
        )
      : null;
    const timer = setTimeout(
      () => onGoneRef.current?.(),
      fade ? FADE_MS : GONE_MS,
    );
    return () => {
      clearTimeout(timer);
      fade?.cancel();
    };
  }, [rootRef, state]);

  useBlink(rootRef, engineRef, hasBlink && state === "waiting");
}
