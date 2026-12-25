/** What moves on its own right now, besides the rows as a whole. */
const moving = new Map<Element, Animation>();

export function getShiftY(element: Element): number {
  const { transform } = getComputedStyle(element);
  return transform === "none" ? 0 : new DOMMatrixReadOnly(transform).m42;
}

/** Notes that `element` is on its way, for as long as the animation runs. */
export function noteDrift(element: Element, animation: Animation): void {
  moving.set(element, animation);
  const forget = () => {
    if (moving.get(element) === animation) moving.delete(element);
  };
  animation.onfinish = forget;
  animation.oncancel = forget;
}

/** How far something still is from its place, because of what it is in. */
export function getDrift(element: Element): number {
  let drift = 0;
  for (const mover of moving.keys()) {
    if (mover.contains(element)) drift += getShiftY(mover);
  }
  return drift;
}
