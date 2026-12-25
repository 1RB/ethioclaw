import type { ReactNode } from "react";
import { catPx, UNIT } from "./cat-size";

interface CatPieceProps {
  /** Where it is in the drawing, in units. */
  box: readonly [x: number, y: number, width: number, height: number];
  children: ReactNode;
}

/** A piece of the drawing in a box of whole pixels at the usual size, so that pieces meet without a seam. */
export function CatPiece({
  box: [x, y, width, height],
  children,
}: CatPieceProps) {
  const left = Math.floor(x * UNIT);
  const top = Math.floor(y * UNIT);
  const right = Math.ceil((x + width) * UNIT);
  const bottom = Math.ceil((y + height) * UNIT);
  const [boxWidth, boxHeight] = [right - left, bottom - top];
  const viewBox = [left, top, boxWidth, boxHeight].map((px) => px / UNIT);

  return (
    <svg
      viewBox={viewBox.join(" ")}
      fill="currentColor"
      className="absolute max-w-none overflow-visible"
      style={{
        left: catPx(left),
        top: catPx(top),
        width: catPx(boxWidth),
        height: catPx(boxHeight),
      }}
    >
      {children}
    </svg>
  );
}
