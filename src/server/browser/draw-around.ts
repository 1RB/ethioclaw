import type { Point } from "./describe-point";
import { VIEWPORT, type BrowserSession } from "./session-store";
import { takePicture } from "./take-picture";

const REACH = { x: 240, y: 160 };
/** At an edge of the screen the place is no longer quite in the middle. */
const MIN_REACH = 60;

function getSpan(at: number, reach: number, size: number) {
  const half = Math.max(MIN_REACH, Math.min(reach, at, size - at));
  const start = Math.max(0, at - half);
  return { start, length: Math.min(size, at + half) - start };
}

/** What is drawn around a place on the screen, as a JPEG with it in the middle. */
export async function drawAround(
  session: BrowserSession,
  { x, y }: Point,
): Promise<Buffer> {
  const across = getSpan(x, REACH.x, VIEWPORT.width);
  const down = getSpan(y, REACH.y, VIEWPORT.height);
  const { bytes } = await takePicture(session, {
    clip: {
      x: across.start,
      y: down.start,
      width: across.length,
      height: down.length,
    },
  });
  return bytes;
}
