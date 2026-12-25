import type { Ref } from "react";
import { cn } from "~/lib/utils";
import { CatEye } from "./cat-eye";
import { CatPart } from "./cat-part";
import { CatPiece } from "./cat-piece";
import { PARTS, type Pose } from "./cat-pose";
import { CAT } from "./cat-shapes";
import { BODY_HEIGHT, catPx, UNIT } from "./cat-size";

interface CatBodyProps {
  sentence: string;
  pose: Pose;
  /** Moves the tip of the tail once in a while. */
  isWorking?: boolean;
  className?: string;
  ref?: Ref<HTMLDivElement>;
  sentenceRef?: Ref<HTMLParagraphElement>;
}

/** The cat as a bubble: as long as its sentence, which is real text inside of it. */
export function CatBody({
  sentence,
  pose,
  isWorking = false,
  className,
  ref,
  sentenceRef,
}: CatBodyProps) {
  const stroke = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: CAT.tailWidth,
    strokeLinecap: "round",
  } as const;

  return (
    <div
      ref={ref}
      className={cn(
        "text-cat w-fit forced-color-adjust-none select-none",
        className,
      )}
      style={{ height: catPx(BODY_HEIGHT) }}
    >
      <div
        data-part="cat"
        className="relative"
        style={PARTS.cat.toFrame(pose, 1, catPx)}
      >
        <span aria-hidden>
          <span
            data-part="bar"
            className="absolute top-0 block origin-left bg-current"
            style={{
              height: catPx(BODY_HEIGHT),
              left: catPx(CAT.bodyFrom * UNIT),
              right: catPx(CAT.rearFrom * UNIT),
            }}
          />
          <span className="absolute top-0 left-full block">
            <CatPart name="rear" pose={pose}>
              <CatPiece box={[-60, 0, 66, 100]}>
                <path d={CAT.rear} />
              </CatPiece>
              <CatPart name="tail" pose={pose} origin={[-46, 91.5]}>
                <CatPiece box={[-56, -10, 140, 120]}>
                  <path d={CAT.tailBase} {...stroke} />
                </CatPiece>
                <CatPart
                  name="tailTip"
                  pose={pose}
                  origin={[62, 38]}
                  className={isWorking ? "motion-safe:animate-cat-tail" : ""}
                >
                  <CatPiece box={[0, -10, 90, 70]}>
                    <path d={CAT.tailTip} {...stroke} />
                  </CatPiece>
                </CatPart>
              </CatPart>
            </CatPart>
          </span>
          <CatPart name="earLeft" pose={pose} origin={[26, 2]}>
            <CatPiece box={[-4, -50, 72, 110]}>
              <path d={CAT.earLeft} />
            </CatPiece>
          </CatPart>
          <CatPart name="earRight" pose={pose} origin={[100, 2]}>
            <CatPiece box={[60, -50, 90, 110]}>
              <path d={CAT.earRight} />
            </CatPiece>
          </CatPart>
          <CatPiece box={[-1, 0, 73, 100]}>
            <path d={CAT.head} />
          </CatPiece>
          {CAT.eyes.map(({ x, y }) => (
            <CatEye key={x} x={x} y={y} pose={pose} />
          ))}
          <CatPiece box={[70, 72, 18, 20]}>
            <path d={CAT.fang} className="fill-cat-foreground" />
          </CatPiece>
        </span>
        <p
          ref={sentenceRef}
          className="text-cat-foreground relative truncate font-semibold"
          style={{
            fontSize: catPx(15),
            lineHeight: catPx(BODY_HEIGHT),
            paddingLeft: catPx(CAT.textFrom * UNIT),
            paddingRight: catPx(CAT.textTo * UNIT),
          }}
        >
          {sentence}
        </p>
      </div>
    </div>
  );
}
