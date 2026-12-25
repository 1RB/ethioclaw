import { noteDrift } from "./drift";

export interface Timing {
  duration: number;
  easing: string;
}

/** What a finger sets off moves on this one clock: the rows, the field and a sent bubble. */
export const GLIDE: Timing = {
  duration: 280,
  easing: "cubic-bezier(0.22, 1, 0.36, 1)",
};

/** The spring of the menus, for an animation from here. */
export function getSpring(): string {
  const spring = getComputedStyle(document.documentElement)
    .getPropertyValue("--spring-ui")
    .trim();
  return CSS.supports("transition-timing-function", spring)
    ? spring
    : GLIDE.easing;
}

/** A card that was answered closes on this one, with everything above it. */
export const getCloseTiming = (): Timing => ({
  duration: 340,
  easing: getSpring(),
});

/** Less than this isn't seen as a move. */
const MIN_GLIDE = 4;

export function hasReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** A change this soon after another still belongs to it. */
const JOIN_MS = 120;
const startedAt = new WeakMap<Element, number>();

/**
 * Lets something that is in its new place already start from `distance` below
 * it. Added to the glides that still run, so they flow into each other. One that
 * comes in the first half of another ends together with it.
 */
export function glide(element: Element, distance: number): void {
  if (Math.abs(distance) < MIN_GLIDE || hasReducedMotion()) return;
  const now = performance.now();
  const since = now - (startedAt.get(element) ?? -Infinity);
  const isJoining = since < JOIN_MS;
  if (!isJoining) startedAt.set(element, now);
  element.animate(
    { transform: [`translateY(${distance}px)`, "translateY(0)"] },
    {
      ...GLIDE,
      duration: GLIDE.duration - (isJoining ? since : 0),
      // Browsers only leave it to the graphics chip if it adds to nothing
      composite: element.getAnimations().length > 0 ? "add" : "replace",
    },
  );
}

const slides = new WeakMap<Element, Animation>();

/**
 * Lets something start from where it was seen, `distance` below its place. It
 * takes over from a slide that still runs.
 */
export function slideFrom(
  element: HTMLElement,
  distance: number,
  timing: Timing,
): void {
  slides.get(element)?.cancel();
  if (Math.abs(distance) < 0.5 || hasReducedMotion()) return;
  const slide = element.animate(
    { transform: [`translateY(${distance}px)`, "none"] },
    timing,
  );
  slides.set(element, slide);
  noteDrift(element, slide);
}
