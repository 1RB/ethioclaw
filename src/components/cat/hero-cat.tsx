import type { ReactNode } from "react";
import { CAT } from "./cat-shapes";

/** Far past any screen: the picture isn't cut off, the page is its frame. */
const FAR = 4000;

interface HeroCatProps {
  width: number;
  height: number;
  /** Where the head is. */
  x: number;
  y: number;
  /** From one row of the body to the next, and how many there are. */
  rowHeight: number;
  rows: number;
  /** The end of the body in the last row, on the page of the drawing. */
  end: number;
  scale: number;
  className?: string;
  /** What is written in the body. */
  children: ReactNode;
}

/** The long cat. It leaves the picture on the right and comes back in a row below. */
export function HeroCat({
  width,
  height,
  x,
  y,
  rowHeight,
  rows,
  end,
  scale,
  className,
  children,
}: HeroCatProps) {
  const thickness = 100 * scale;
  const lastY = y + (rows - 1) * rowHeight;
  const outline = {
    fill: "none",
    stroke: "var(--brand)",
    strokeWidth: 13,
    strokeLinejoin: "round",
  } as const;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      fill="#17110F"
      aria-hidden
      className={className}
    >
      {Array.from({ length: rows - 2 }, (_, i) => (
        <rect
          key={i}
          x={-FAR}
          y={y + (i + 1) * rowHeight}
          width={2 * FAR}
          height={thickness}
        />
      ))}
      <g transform={`translate(${end} ${lastY}) scale(${scale})`}>
        <path d={`M${-FAR} 0H-46A50 50 0 0 1 -46 100H${-FAR}Z`} />
        <path
          d={CAT.tail}
          fill="none"
          stroke="#17110F"
          strokeWidth={CAT.tailWidth}
          strokeLinecap="round"
        />
      </g>
      <g transform={`translate(${x} ${y}) scale(${scale})`}>
        <g transform="translate(0 -7)">
          <path d={CAT.claw} {...outline} />
          <path d={CAT.paw} {...outline} />
        </g>
        <path d={`M${FAR} 0H30L2.8 6L0 54C0 79 21.5 100 48 100H${FAR}Z`} />
        <path d={CAT.earLeft} />
        <path d={CAT.earRight} />
        <g transform="translate(0 -7)">
          <path d={CAT.claw} fill="#FFFFFF" />
          <path d={CAT.paw} />
          <path
            d={CAT.toes}
            stroke="#FFFFFF"
            strokeWidth={4.5}
            strokeLinecap="round"
          />
        </g>
        <path d={CAT.restingEyes} fill="#FFFFFF" />
        <path d={CAT.fang} fill="#FFFFFF" />
      </g>
      <g
        fill="#FFFFFF"
        fontSize={0.81 * thickness}
        fontWeight={800}
        letterSpacing={0}
      >
        {children}
      </g>
    </svg>
  );
}
