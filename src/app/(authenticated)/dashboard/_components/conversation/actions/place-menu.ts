interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface Size {
  width: number;
  height: number;
}

interface PlaceMenuParams {
  /** The part of the screen that can be used: no notch, no keyboard. */
  area: Box;
  /** The bubble, or a point or control for a mouse or keyboard. */
  anchor: Box;
  side: "left" | "right";
  /** Null when the message takes no reactions. */
  bar: Size | null;
  menu: Size;
  gap: number;
}

export interface MenuPlacement {
  bubble: { top: number; height: number };
  bar: { left: number; top: number } | null;
  menu: { left: number; top: number; maxHeight: number };
}

/** A sliver of a long bubble is still enough to see which one it is. */
const MIN_BUBBLE = 48;

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(value, max));

/**
 * Stacks the reactions, the bubble and the actions so that all of them are in
 * view. The bubble stays where it is if it can, is moved if it must be, and is
 * cut off if it is too tall.
 */
export function placeMenu({
  area,
  anchor,
  side,
  bar,
  menu,
  gap,
}: PlaceMenuParams): MenuPlacement {
  const above = bar ? bar.height + gap : 0;
  const free = area.height - above - gap;
  const maxHeight = Math.max(0, free - Math.min(anchor.height, MIN_BUBBLE));
  const below = Math.min(menu.height, maxHeight);
  const height = Math.min(anchor.height, free - below);
  const top = clamp(
    anchor.top,
    area.top + above,
    area.top + area.height - below - gap - height,
  );

  const alignTo = ({ width }: Size) =>
    clamp(
      side === "left" ? anchor.left : anchor.left + anchor.width - width,
      area.left,
      Math.max(area.left, area.left + area.width - width),
    );

  return {
    bubble: { top, height },
    bar: bar && { left: alignTo(bar), top: top - above },
    menu: { left: alignTo(menu), top: top + height + gap, maxHeight },
  };
}
