/** One movement of one value, from the moment it was set off. Time is in seconds. */
export interface Spring {
  start: number;
  from: number;
  speed: number;
  to: number;
  /** How fast it is, in radians per second. */
  stiffness: number;
  /** 1 comes to rest without swinging past. */
  damping: number;
}

/** Where a spring is at a moment, and how fast. A closed formula, so nothing has to be simulated. */
export function springAt(
  spring: Spring,
  time: number,
): { value: number; speed: number } {
  const { from, to, speed, stiffness: w, damping: z } = spring;
  const t = time - spring.start;
  if (t <= 0) return { value: from, speed };
  const away = from - to;

  if (z >= 1) {
    const pull = speed + w * away;
    const decay = Math.exp(-w * t);
    return {
      value: to + (away + pull * t) * decay,
      speed: (pull - w * (away + pull * t)) * decay,
    };
  }

  const swing = w * Math.sqrt(1 - z * z);
  const pull = (speed + z * w * away) / swing;
  const decay = Math.exp(-z * w * t);
  const cos = Math.cos(swing * t);
  const sin = Math.sin(swing * t);
  const offset = away * cos + pull * sin;
  return {
    value: to + decay * offset,
    speed: decay * (-z * w * offset + swing * (pull * cos - away * sin)),
  };
}
