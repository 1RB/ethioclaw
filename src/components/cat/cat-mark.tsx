import { cn } from "~/lib/utils";
import { CAT } from "./cat-shapes";

interface CatMarkProps {
  /** In px. It is twice as wide as it is high. */
  height?: number;
  className?: string;
}

/** The whole cat, small: the brand mark. The body follows the text colour. */
export function CatMark({ height = 24, className }: CatMarkProps) {
  return (
    <svg
      viewBox="-4 -52 312 156"
      width={height * 2}
      height={height}
      fill="currentColor"
      aria-hidden
      className={cn("text-cat shrink-0", className)}
    >
      <path d="M186 0H30L2.8 6L0 54C0 79 21.5 100 48 100H186A50 50 0 0 0 186 0Z" />
      <path d={CAT.earLeft} />
      <path d={CAT.earRight} />
      <path
        d={CAT.tail}
        transform="translate(232)"
        fill="none"
        stroke="currentColor"
        strokeWidth={CAT.tailWidth}
        strokeLinecap="round"
      />
      <g className="fill-cat-foreground">
        <path d={CAT.restingEyes} />
        <path d={CAT.fang} />
      </g>
    </svg>
  );
}
