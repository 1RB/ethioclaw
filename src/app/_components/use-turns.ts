import { useEffect, useState, type RefObject } from "react";

/** The apps and the examples have the same, half a turn apart, so only one thing moves. */
const TURN_MS = 5_600;

/** Nothing changes under a finger, beside someone who writes, or out of sight. */
function canTurn(element: HTMLElement): boolean {
  if (document.hidden) return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return false;
  }
  if (element.matches(":hover, :focus-within")) return false;
  if (element.closest("section")?.querySelector("textarea")?.value)
    return false;
  const { top, bottom } = element.getBoundingClientRect();
  return bottom > 0 && top < window.innerHeight;
}

/** Counts up every few seconds, for what takes turns in the hero. */
export function useTurns(
  ref: RefObject<HTMLElement | null>,
  delayMs: number,
): number {
  const [turns, setTurns] = useState(0);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    const turn = () => {
      if (ref.current && canTurn(ref.current)) {
        setTurns((current) => current + 1);
      }
    };
    const start = setTimeout(() => {
      turn();
      interval = setInterval(turn, TURN_MS);
    }, delayMs);
    return () => {
      clearTimeout(start);
      clearInterval(interval);
    };
  }, [ref, delayMs]);

  return turns;
}
