import { UNIT } from "./cat-size";
import { DUCKED, riseUp, runIn, type Moves } from "./cat-moves";
import { HOLDING, RESTING, type Pose } from "./cat-pose";

/** With more room than this beside the card, the screen's edge is too far away. */
const NEAR_EDGE_PX = 40;
/** It looks at the card from the start, which is one movement less. */
const START: Pose = { ...RESTING, lookY: HOLDING.lookY };
/** The rounded end and its tail, still out of the picture. */
const REAR = 60 * UNIT;

interface Entrance {
  from: Pose;
  moves: Moves;
  /** How far the picture reaches past the cat's place, up to the screen's edge. */
  reach: number;
}

/** From the right edge of a phone. On a wide screen it comes up from behind the card. */
export function getEntrance(
  root: HTMLElement,
  body: HTMLElement,
  scale: number,
): Entrance {
  const place = root.getBoundingClientRect();
  const reach = document.documentElement.clientWidth - place.right;
  if (reach < 0 || reach > NEAR_EDGE_PX) {
    return {
      from: { ...START, duck: DUCKED, tail: -10, tailTip: -16 },
      moves: riseUp,
      reach: 0,
    };
  }
  const distance = (root.offsetWidth - body.offsetLeft + reach) / scale;
  const stretch = Math.max(0, distance - body.offsetWidth / scale + REAR);
  return {
    from: { ...START, x: distance, stretch, tail: -8, tailTip: -14 },
    moves: runIn(distance, stretch),
    reach,
  };
}
