import { CAT } from "./cat-shapes";
import type { CatState } from "./cat-state";
import { UNIT } from "./cat-size";

/** Everything about the cat that can move, one number each. */
export interface Pose {
  /** The whole cat to the right, in px of the drawing, as every length here. */
  x: number;
  /** How much longer the body is than its sentence, in px. */
  stretch: number;
  /** The whole cat down behind the card, in px. */
  duck: number;
  /** The paw up from the card, in units. From `PAW_UP` on the body hides it. */
  lift: number;
  swing: number;
  /** 0 is drawn in, 1 is out. */
  claw: number;
  tail: number;
  tailTip: number;
  /** 0 is open, 1 is closed. */
  lid: number;
  joy: number;
  lookX: number;
  lookY: number;
  earLeft: number;
  earRight: number;
  ears: number;
}

export type Channel = keyof Pose;
export type Frame = { transform: string } | { opacity: number };

export const PAW_UP = 60;
/** The leg is short here: the whole paw shows, and it reaches 22 px into the card. */
const LEG_UP = 30;

export const HOLDING: Pose = {
  x: 0,
  stretch: 0,
  duck: 0,
  lift: 0,
  swing: 0,
  claw: 1,
  tail: 0,
  tailTip: 0,
  lid: 0.5,
  joy: 0,
  lookX: 0,
  lookY: 0.4,
  earLeft: 0,
  earRight: 0,
  ears: 1,
};
/** With the paw to itself. */
export const RESTING: Pose = { ...HOLDING, lift: PAW_UP, claw: 0, lookY: 0 };

/** Only the ears show above the card, lower than the gap to what stands above. */
export const SLIPPED = 30;

/** Where each state ends up, for when nothing moves on the way. */
export const POSES: Record<CatState, Pose> = {
  waiting: HOLDING,
  "letting-go": { ...RESTING, joy: 1 },
  "backing-off": { ...RESTING, lookX: 0.3, lookY: 1 },
  "stepping-back": RESTING,
  gone: { ...RESTING, duck: SLIPPED },
};

export const CHANNELS = Object.keys(HOLDING) as Channel[];

/** Writes a length of the drawing for the page, where it may be larger. */
export type ToLength = (px: number) => string;

const round = (value: number) => Math.round(value * 1000) / 1000;
const move = (x: number, y: number, toLength: ToLength) =>
  `translate(${toLength(round(x))}, ${toLength(round(y))})`;
const turn = (degrees: number) => `rotate(${round(degrees)}deg)`;
const clamp = (value: number) => Math.min(1, Math.max(0, value));

interface Part {
  channels: Channel[];
  /** `barWidth` is the plain part of the body at rest, in px. */
  toFrame: (pose: Pose, barWidth: number, toLength: ToLength) => Frame;
}

const definePart = (channels: Channel[], toFrame: Part["toFrame"]): Part => ({
  channels,
  toFrame,
});

/** How each moving part of the drawing follows the pose. */
export const PARTS = {
  cat: definePart(["x", "duck"], ({ x, duck }, _, toLength) => ({
    transform: move(x, duck, toLength),
  })),
  bar: definePart(["stretch"], ({ stretch }, barWidth) => ({
    transform: `scaleX(${round(Math.max(0, 1 + stretch / barWidth))})`,
  })),
  rear: definePart(["stretch"], ({ stretch }, _, toLength) => ({
    transform: move(stretch, 0, toLength),
  })),
  tail: definePart(["tail"], ({ tail }) => ({ transform: turn(tail) })),
  tailTip: definePart(["tailTip"], ({ tailTip }) => ({
    transform: turn(tailTip),
  })),
  earLeft: definePart(["earLeft", "ears"], ({ earLeft, ears }) => ({
    transform: `${turn(earLeft)} scaleY(${round(ears)})`,
  })),
  earRight: definePart(["earRight", "ears"], ({ earRight, ears }) => ({
    transform: `${turn(earRight)} scaleY(${round(ears)})`,
  })),
  lid: definePart(["lid"], ({ lid }) => ({
    transform: `scaleY(${round(clamp(lid))})`,
  })),
  pupil: definePart(
    ["lookX", "lookY", "joy"],
    ({ lookX, lookY, joy }, _, toLength) => ({
      transform: `${move(lookX * 8 * UNIT, (lookY * 7 - joy * 4.5) * UNIT, toLength)} scale(${round(1 + joy * 0.66)})`,
    }),
  ),
  // It isn't cut off by the card's edge, so it goes when the body ducks
  leg: definePart(["lift", "duck"], ({ lift, duck }) => ({
    opacity: lift > PAW_UP - 8 ? 0 : round(clamp(1 - duck / 14)),
  })),
  paw: definePart(
    ["x", "lift", "swing"],
    ({ x, lift, swing }, _, toLength) => ({
      transform: `${move(x, -(lift + LEG_UP) * UNIT, toLength)} ${turn(swing)}`,
    }),
  ),
  claw: definePart(["claw"], ({ claw }, _, toLength) => ({
    transform: `${move((claw - 1) * 14 * UNIT, (claw - 1) * 36 * UNIT, toLength)} scale(${round(0.5 + 0.5 * Math.max(0, claw))})`,
  })),
  toes: definePart(["lift"], ({ lift }) => ({
    transform: `scaleY(${round(clamp((40 - lift) / 20))})`,
  })),
} satisfies Record<string, Part>;

export type PartName = keyof typeof PARTS;

/** The plain part of a body this long. Never 0, since the bar is scaled by it. */
export const getBarWidth = (bodyWidth: number) =>
  Math.max(1, bodyWidth - (CAT.bodyFrom + CAT.rearFrom) * UNIT);
