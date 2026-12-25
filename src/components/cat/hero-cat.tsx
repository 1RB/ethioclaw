"use client";

import { useRef, type CSSProperties } from "react";
import { cn } from "~/lib/utils";
import { CatFace } from "./cat-face";
import { CatPaws } from "./cat-paws";
import { CAT, INK } from "./cat-shapes";
import { useBlink } from "./use-blink";

/** Far past any screen: the picture isn't cut off, the page is its frame. */
const FAR = 4000;
const BODY = 56;
/** How far the colour goes down on a dark page, where the paws would be lost. */
const FOLD = 27;

interface HeroCatProps {
  width: number;
  /** The edge it lies on, which is the lower edge of the picture. */
  floor: number;
  scale: number;
  /** Between the two rows of the body. */
  gap: number;
  /** The middle of the head, and where the upper row turns into the rump. */
  headX: number;
  rumpX: number;
  /** Left out if the words are not part of the drawing. */
  text?: { x: number; size: number };
  /** Which way the field is, seen from the head. */
  gazeX: number;
  className?: string;
}

/**
 * The long cat with the words in it. The body leaves the page on the left and
 * comes back in the row below.
 */
export function HeroCat({
  width,
  floor,
  scale,
  gap,
  headX,
  rumpX,
  text,
  gazeX,
  className,
}: HeroCatProps) {
  const ref = useRef<SVGSVGElement>(null);
  useBlink(ref, true);
  const upper = floor - BODY * scale - gap;
  const toBaseline = (y: number, size: number) =>
    y - (BODY * scale) / 2 + size * 0.352;

  return (
    <svg
      ref={ref}
      viewBox={`0 0 ${width} ${floor}`}
      aria-hidden
      style={{ "--gaze-x": `${gazeX}px`, "--cat": INK } as CSSProperties}
      className={cn("cat hero-cat overflow-visible", className)}
    >
      <g transform={`translate(${rumpX} ${upper}) scale(${scale})`}>
        <path className="cat-tail" d={CAT.tail} />
        {/* In one path with the bar, as every joint is a visible line at this size */}
        <path d={CAT.rump.replace("M-2", `M${-FAR}`)} />
      </g>
      <g transform={`translate(${headX} ${floor}) scale(${scale})`}>
        <path
          className="fill-brand hidden dark:block"
          d={`M${-FAR} -1H${FAR}V${FOLD}H${-FAR}Z`}
        />
        <path
          d={CAT.shoulder.replace("H112", `H${FAR}`)}
          transform="scale(-1 1)"
        />
        <CatFace />
        <CatPaws />
      </g>
      {text && (
        <g fill="#FFFFFF" fontSize={text.size} fontWeight={800}>
          <text x={text.x} y={toBaseline(upper, text.size)}>
            Text me.
          </text>
          <text x={text.x} y={toBaseline(floor, text.size)}>
            I’ll claw it.
          </text>
        </g>
      )}
    </svg>
  );
}
