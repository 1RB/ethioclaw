import type { ReactNode } from "react";
import { cn } from "~/lib/utils";
import { PARTS, type PartName, type Pose } from "./cat-pose";
import { catPx, UNIT } from "./cat-size";

interface CatPartProps {
  name: PartName;
  /** The pose it is first drawn in. From then on the engine moves it. */
  pose: Pose;
  /** The point it turns around, in units. */
  origin?: readonly [x: number, y: number];
  className?: string;
  children?: ReactNode;
}

/** A part that moves. It has no size of its own, its pieces stand where they are drawn. */
export function CatPart({
  name,
  pose,
  origin: [x, y] = [0, 0],
  className,
  children,
}: CatPartProps) {
  return (
    <span
      data-part={name}
      className={cn("absolute top-0 left-0 block", className)}
      style={{
        ...PARTS[name].toFrame(pose, 1, catPx),
        transformOrigin: `${catPx(x * UNIT)} ${catPx(y * UNIT)}`,
      }}
    >
      {children}
    </span>
  );
}
