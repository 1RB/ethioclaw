import { CatPart } from "./cat-part";
import { CatPiece } from "./cat-piece";
import type { Pose } from "./cat-pose";
import { CAT } from "./cat-shapes";

/** The leg, drawn behind the body so that the body hides it when it is up. */
export function CatPaw({ pose }: { pose: Pose }) {
  return (
    <CatPart name="leg" pose={pose}>
      <CatPart name="paw" pose={pose} origin={[125, 70]}>
        <CatPart name="claw" pose={pose} origin={[160, 166]}>
          <CatPiece box={[140, 156, 44, 56]}>
            <path d={CAT.claw} className="fill-brand" />
          </CatPiece>
        </CatPart>
        <CatPiece box={[94, 86, 92, 94]}>
          <path d={CAT.paw} />
        </CatPiece>
        <CatPart name="toes" pose={pose} origin={[0, 174]}>
          <CatPiece box={[118, 154, 34, 24]}>
            <path
              d={CAT.toes}
              strokeWidth={4.5}
              strokeLinecap="round"
              className="stroke-cat-foreground"
            />
          </CatPiece>
        </CatPart>
      </CatPart>
    </CatPart>
  );
}
