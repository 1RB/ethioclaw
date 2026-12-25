import "./cat.css";
import { CAT, EYE, INK } from "./cat-shapes";

const { x, y, radius, pupilX, pupilY } = EYE;
/** The lids reach a little past the eye, or its white shows at the rim. */
const LID = radius + 1;

/**
 * The head, for inside an `<svg>` whose colour is the cat's. What moves is moved
 * by `cat.css`. Each part turns or grows from its own 0,0, so that no browser
 * has to agree with another on where the origin of a transform is.
 */
export function CatFace() {
  return (
    <>
      <path d={CAT.skull} />
      {[1, -1].map((side) => (
        <g key={side} transform={`scale(${side} 1) translate(24 -68)`}>
          <g className="cat-ear">
            <path d={CAT.ear} transform="translate(-24 68)" />
          </g>
        </g>
      ))}
      {[-x, x].map((eyeX) => (
        <g key={eyeX} transform={`translate(${eyeX} ${y})`}>
          <circle r={radius} fill="var(--cat-eye)" />
          <g className="cat-pupil">
            <ellipse cy={1} rx={pupilX} ry={pupilY} fill={INK} />
            <circle cx={5.4} cy={-1.4} r={4.4} fill="var(--cat-shine)" />
          </g>
          <g transform={`translate(0 ${radius + 9})`}>
            <path
              className="cat-smile"
              d={`M${-LID - 5} 0V-19A${LID + 5} ${LID} 0 0 1 ${LID + 5} -19V0Z`}
            />
          </g>
          <g transform={`translate(0 ${-LID})`}>
            <rect
              className="cat-lid"
              x={-LID}
              width={2 * LID}
              height={2 * LID}
            />
          </g>
        </g>
      ))}
      <path d={CAT.nose} fill="var(--brand)" />
    </>
  );
}
