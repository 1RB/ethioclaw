import type { CSSProperties } from "react";
import { cn } from "~/lib/utils";
import { CatFace } from "./cat-face";
import { CAT, INK } from "./cat-shapes";

/** Up to this size, in px, the usual eyes turn into rings. */
const SMALL = 48;

interface CatAvatarProps {
  /** In px. */
  size?: number;
  className?: string;
}

/** A drawing of its own: the eyes are bigger, and the pupil hangs from the lid. */
function SmallFace() {
  return (
    <>
      <path d={CAT.skull} />
      <path d={CAT.ear} />
      <path d={CAT.ear} transform="scale(-1 1)" />
      {[-38, 38].map((x) => (
        <g key={x} transform={`translate(${x} -43)`}>
          <path
            d="M-19.5 0H19.5V7.5A19.5 19.5 0 0 1 -19.5 7.5Z"
            fill="#FFFFFF"
          />
          <path d="M-6.5 -1H6.5V11A6.5 9 0 0 1 -6.5 11Z" />
        </g>
      ))}
      <path
        d={CAT.nose}
        transform="translate(0 5) scale(1.3)"
        className="fill-brand"
      />
    </>
  );
}

/** The cat's face in a round picture, the same in light and dark. */
export function CatAvatar({ size = 36, className }: CatAvatarProps) {
  return (
    <span
      aria-hidden
      className={cn(
        "bg-brand block shrink-0 overflow-hidden rounded-full",
        className,
      )}
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="-93 -138 186 186"
        style={{ "--cat": INK } as CSSProperties}
        className="cat size-full"
      >
        {size > SMALL ? <CatFace /> : <SmallFace />}
      </svg>
    </span>
  );
}
