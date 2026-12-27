"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  type ClipboardEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { cn } from "~/lib/utils";
import { GLIDE, hasReducedMotion } from "../conversation/thread/glide";
import { bindPageGestures } from "./bind-page-gestures";
import { getKeyStep } from "./get-key-step";
import type { StepQueue } from "./step-queue";
import {
  centerOn,
  getStart,
  keepInside,
  zoomAround,
  type Size,
  type Zoom,
} from "./zoom";

/** Smaller changes are a line of text, not another layout or a keyboard. */
const SAME_PX = 2;

interface PageSurfaceProps {
  size: Size;
  /** The address without what comes after its path. Another page starts at its top. */
  path: string;
  /** What the page is called, for a screen reader. */
  label: string;
  hasControl: boolean;
  /** Fills the box with a part of the page, where all of it would be too small. */
  isFilling: boolean;
  steps: StepQueue;
  onPress: () => void;
  /** Escape leaves the page, or the keyboard would never get out of it. */
  onLeave: () => void;
  className?: string;
  /** The picture of the page and what moves on it. */
  children: ReactNode;
}

/**
 * A page to look at closely and, with control, to use as if it were here: tap,
 * scroll, drag, zoom and type.
 */
export function PageSurface({
  size,
  path,
  label,
  hasControl,
  isFilling,
  steps,
  onPress,
  onLeave,
  className,
  children,
}: PageSurfaceProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const paperRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLSpanElement>(null);
  const zoomRef = useRef<Zoom>({ scale: 1, x: 0, y: 0 });
  const isChangedRef = useRef(false);
  const pressedRef = useRef<{ x: number; y: number } | null>(null);
  const latestRef = useRef({ hasControl, onPress });
  latestRef.current = { hasControl, onPress };
  const { width, height } = size;

  useLayoutEffect(() => {
    const [box, paper] = [boxRef.current, paperRef.current];
    if (!box || !paper) return;
    const page = { width, height };
    const getBox = () => ({ width: box.clientWidth, height: box.clientHeight });
    const put = (zoom: Zoom, isGliding = false) => {
      const before = getComputedStyle(paper).transform;
      zoomRef.current = zoom;
      const { scale, x, y } = zoom;
      const transform = `translate(${x}px, ${y}px) scale(${scale})`;
      paper.style.transform = transform;
      paper.style.setProperty("--unscale", String(1 / scale));
      if (isGliding && before !== "none" && !hasReducedMotion()) {
        paper.animate({ transform: [before, transform] }, GLIDE);
      }
    };

    let last = getBox();
    isChangedRef.current = false;
    pressedRef.current = null;
    put(getStart(page, last, isFilling), true);

    const observer = new ResizeObserver(() => {
      const now = getBox();
      const isSameWidth = Math.abs(now.width - last.width) < SAME_PX;
      if (isSameWidth && Math.abs(now.height - last.height) < SAME_PX) return;
      last = now;
      const pressed = pressedRef.current;
      // The keyboard came: what they tapped stays in sight, as large as it was
      if (isSameWidth && isFilling && (pressed || isChangedRef.current)) {
        put(
          pressed
            ? centerOn(zoomRef.current, pressed, page, now)
            : keepInside(zoomRef.current, page, now),
          true,
        );
      } else put(getStart(page, now, isFilling));
    });
    observer.observe(box);

    const unbind = bindPageGestures(box, {
      hasControl: () => latestRef.current.hasControl,
      getZoom: () => zoomRef.current,
      pan: (dx, dy) => {
        const { scale, x, y } = zoomRef.current;
        const next = keepInside(
          { scale, x: x + dx, y: y + dy },
          page,
          getBox(),
        );
        isChangedRef.current = true;
        put(next);
        return { x: x + dx - next.x, y: y + dy - next.y };
      },
      zoom: (factor, at) => {
        isChangedRef.current = true;
        put(zoomAround(zoomRef.current, factor, at, page, getBox()));
      },
      act: (step) => steps.add(step),
      press: (at, isHeld) => {
        const ring = ringRef.current;
        if (!isHeld) {
          pressedRef.current = at;
          latestRef.current.onPress();
        }
        if (!ring) return;
        ring.style.translate = `${at.x}px ${at.y}px`;
        ring.getAnimations().forEach((animation) => animation.cancel());
        const isStill = hasReducedMotion();
        ring.animate(
          isHeld
            ? { opacity: [0, 0.8] }
            : {
                opacity: [0.8, 0],
                ...(!isStill && { scale: ["0.4", "1.2"] }),
              },
          {
            duration: isHeld ? 160 : 420,
            easing: "ease-out",
            fill: isHeld ? "forwards" : "none",
          },
        );
      },
    });
    return () => {
      observer.disconnect();
      unbind();
    };
  }, [width, height, path, isFilling, steps]);

  useEffect(() => {
    if (hasControl) boxRef.current?.focus({ preventScroll: true });
  }, [hasControl]);

  const handleKeyDown = (event: KeyboardEvent) => {
    if (!hasControl) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onLeave();
      return;
    }
    const step = getKeyStep(event.nativeEvent);
    if (!step) return;
    event.preventDefault();
    steps.add(step);
  };
  const handlePaste = (event: ClipboardEvent) => {
    const text = event.clipboardData.getData("text/plain");
    if (!hasControl || !text) return;
    event.preventDefault();
    steps.add({ type: "type", text: text.slice(0, 5_000) });
  };

  return (
    <div
      ref={boxRef}
      style={isFilling ? undefined : { aspectRatio: width / height }}
      role={hasControl ? "application" : "img"}
      aria-label={hasControl ? `${label}. Escape leaves the page.` : label}
      tabIndex={hasControl ? 0 : undefined}
      data-own-escape={hasControl ? "" : undefined}
      onKeyDown={handleKeyDown}
      onPaste={handlePaste}
      className={cn(
        "focus-visible:ring-ring relative touch-none overflow-hidden outline-none select-none focus-visible:ring-2",
        className,
      )}
    >
      <div
        ref={paperRef}
        style={{ width, height }}
        className="absolute top-0 left-0 origin-top-left"
      >
        {children}
        <span ref={ringRef} aria-hidden className="absolute opacity-0">
          <span className="bg-signal/40 ring-signal absolute -top-6 -left-6 block size-12 scale-(--unscale) rounded-full ring-2" />
        </span>
      </div>
    </div>
  );
}
