const WIDTH = 176;
const HEIGHT = 48;
const RADIUS_X = 80;
const RADIUS_Y = 38;
const BASE = 44;

const ARC = `M ${WIDTH / 2 - RADIUS_X} ${BASE} A ${RADIUS_X} ${RADIUS_Y} 0 0 1 ${WIDTH / 2 + RADIUS_X} ${BASE}`;

/** How much of the day is over, as the way of the sun. `progress` is 0 to 1. */
export function SunArc({ progress }: { progress: number }) {
  const angle = Math.PI * (1 - progress);
  const x = WIDTH / 2 + RADIUS_X * Math.cos(angle);
  const y = BASE - RADIUS_Y * Math.sin(angle);

  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className="w-44 overflow-visible"
      fill="none"
      strokeLinecap="round"
    >
      <path d={ARC} className="stroke-border" strokeWidth={2} />
      <circle cx={x} cy={y} r={13} className="fill-sun/20" />
      <circle cx={x} cy={y} r={7} className="fill-sun" />
    </svg>
  );
}
