import { CAT, PAWS } from "./cat-shapes";

/** Both paws as they hang over an edge at `y = 0`, for inside an `<svg>`. */
export function CatPaws() {
  return PAWS.map(({ x, y }) => (
    <g key={x} transform={`translate(${x} ${y})`}>
      <g className="cat-paw">
        <path d={CAT.paw} />
        <path
          d={CAT.toes}
          stroke="var(--cat-eye)"
          strokeWidth={3}
          strokeLinecap="round"
        />
      </g>
    </g>
  ));
}
