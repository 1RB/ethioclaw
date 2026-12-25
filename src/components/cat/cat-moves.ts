import type { Move } from "./cat-engine";
import { PAW_UP, type Channel } from "./cat-pose";
import type { CatState } from "./cat-state";

export type Moves = Partial<Record<Channel, Move | Move[]>>;

/** Behind the card with ears and all. */
export const DUCKED = 46;

/** The paw comes down on the card and the claw goes in, `after` this many ms. */
const hold = (after: number): Moves => ({
  lift: { to: 0, stiffness: 38, damping: 0.82, after },
  swing: [
    { to: -14, stiffness: 70, after },
    { to: 0, stiffness: 34, damping: 0.7, after: after + 35 },
  ],
  claw: { to: 1, stiffness: 48, damping: 0.8, after: after + 105 },
  lookY: { to: 0.4, stiffness: 24, after },
});

const release: Moves = {
  claw: { to: 0, stiffness: 70 },
  lift: { to: PAW_UP, stiffness: 38, after: 24 },
  swing: [
    { to: -12, stiffness: 44 },
    { to: 0, stiffness: 40, after: 180 },
  ],
};

const wagTail = (after: number): Moves => ({
  tail: [
    { to: 6, stiffness: 26, after },
    { to: 0, stiffness: 26, damping: 0.8, after: after + 110 },
  ],
  tailTip: [
    { to: 14, stiffness: 26, after },
    { to: 0, stiffness: 26, damping: 0.8, after: after + 125 },
  ],
});

/** Head first from the edge of the screen, already running. The rear catches up. */
export const runIn = (distance: number, stretch: number): Moves => ({
  x: { to: 0, stiffness: 25, kick: -distance * 21 },
  stretch: { to: 0, stiffness: 26, after: 90, kick: -stretch * 12 },
  earLeft: { to: 0, stiffness: 32, damping: 0.75, after: 150, kick: -50 },
  earRight: { to: 0, stiffness: 32, damping: 0.75, after: 165, kick: 60 },
  tail: { to: 0, stiffness: 28, damping: 0.8, after: 230 },
  tailTip: { to: 0, stiffness: 28, damping: 0.8, after: 245 },
  ...hold(200),
});

/** Up from behind the card, where the edge of the screen is too far to run from. */
export const riseUp: Moves = {
  duck: { to: 0, stiffness: 30, damping: 0.86 },
  earLeft: { to: 0, stiffness: 32, damping: 0.75, after: 60, kick: -50 },
  earRight: { to: 0, stiffness: 32, damping: 0.75, after: 75, kick: 60 },
  tail: { to: 0, stiffness: 28, damping: 0.8, after: 40 },
  tailTip: { to: 0, stiffness: 28, damping: 0.8, after: 60 },
  ...hold(170),
};

/** From any state, also from the middle of another movement. */
export const TO_STATE: Record<CatState, Moves> = {
  waiting: {
    ...hold(0),
    duck: { to: 0, stiffness: 30 },
    ears: { to: 1, stiffness: 30 },
    joy: { to: 0, stiffness: 30 },
    lookX: { to: 0, stiffness: 24 },
  },
  "letting-go": {
    ...release,
    ...wagTail(40),
    duck: { to: 0, stiffness: 30 },
    ears: { to: 1, stiffness: 30 },
    joy: { to: 1, stiffness: 32, after: 70 },
    lookX: { to: 0, stiffness: 24 },
    lookY: { to: 0, stiffness: 24 },
  },
  "backing-off": {
    ...release,
    ...wagTail(40),
    duck: { to: 0, stiffness: 30 },
    ears: { to: 1, stiffness: 30 },
    joy: { to: 0, stiffness: 30 },
    lookX: { to: 0.3, stiffness: 24 },
    lookY: { to: 1, stiffness: 24 },
  },
  "stepping-back": {
    ...release,
    duck: { to: 0, stiffness: 30 },
    ears: { to: 1, stiffness: 30 },
    joy: { to: 0, stiffness: 30 },
    lookX: { to: 0, stiffness: 24 },
    lookY: { to: 0, stiffness: 24 },
  },
  // From `SLIPPED` on. The paw is hidden there
  gone: { duck: { to: DUCKED, stiffness: 20 } },
};

export const BLINK: Moves = {
  lid: [
    { to: 0.84, stiffness: 70 },
    { to: 0.5, stiffness: 34, after: 95 },
  ],
};
