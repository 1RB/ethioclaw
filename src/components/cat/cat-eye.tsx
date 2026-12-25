import { CatPart } from "./cat-part";
import { CatPiece } from "./cat-piece";
import type { Pose } from "./cat-pose";
import { CAT } from "./cat-shapes";
import { catPx, UNIT } from "./cat-size";

const LID = 42;

interface CatEyeProps {
  x: number;
  y: number;
  pose: Pose;
}

/** A pupil that looks around, under a lid that comes down from the top. */
export function CatEye({ x, y, pose }: CatEyeProps) {
  return (
    <>
      <CatPiece box={[x - 20, y - 20, 40, 40]}>
        <circle
          cx={x}
          cy={y}
          r={CAT.eyeRadius}
          className="fill-cat-foreground"
        />
      </CatPiece>
      <CatPart name="pupil" pose={pose} origin={[x, y]}>
        <CatPiece box={[x - 14, y - 14, 28, 28]}>
          <circle cx={x} cy={y} r={CAT.pupilRadius} />
        </CatPiece>
      </CatPart>
      <span
        className="absolute block"
        style={{
          left: catPx((x - LID / 2) * UNIT),
          top: catPx((y - LID / 2) * UNIT),
        }}
      >
        <CatPart name="lid" pose={pose}>
          <span
            className="block bg-current"
            style={{ width: catPx(LID * UNIT), height: catPx(LID * UNIT) }}
          />
        </CatPart>
      </span>
    </>
  );
}
