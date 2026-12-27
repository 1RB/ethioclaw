export interface Size {
  width: number;
  height: number;
}

/** Where the page lies in the box that shows it, in pixels of the screen. */
export interface Zoom {
  /** Pixels of the screen for each of the page. */
  scale: number;
  x: number;
  y: number;
}

const MAX_ZOOM = 5;
/** Further than this, the page would be hard to find one's way on. */
const MAX_START = 2.4;

function getFit(page: Size, box: Size): number {
  return Math.min(box.width / page.width, box.height / page.height);
}

/** Keeps the page over the box, or in its middle where it is smaller. */
export function keepInside(zoom: Zoom, page: Size, box: Size): Zoom {
  const fit = getFit(page, box);
  const scale = Math.max(fit, Math.min(fit * MAX_ZOOM, zoom.scale));
  const place = (at: number, length: number, room: number) =>
    length <= room
      ? (room - length) / 2
      : Math.min(0, Math.max(room - length, at));
  return {
    scale,
    x: place(zoom.x, page.width * scale, box.width),
    y: place(zoom.y, page.height * scale, box.height),
  };
}

/** Changes the scale around a point of the box, which stays where it is. */
export function zoomAround(
  zoom: Zoom,
  factor: number,
  at: { x: number; y: number },
  page: Size,
  box: Size,
): Zoom {
  const fit = getFit(page, box);
  const scale = Math.max(fit, Math.min(fit * MAX_ZOOM, zoom.scale * factor));
  const ratio = scale / zoom.scale;
  return keepInside(
    {
      scale,
      x: at.x - (at.x - zoom.x) * ratio,
      y: at.y - (at.y - zoom.y) * ratio,
    },
    page,
    box,
  );
}

/** Whole while they watch. On a phone in their hands, as high as there is room. */
export function getStart(page: Size, box: Size, isFilling: boolean): Zoom {
  const fit = getFit(page, box);
  const full = Math.max(box.width / page.width, box.height / page.height);
  const scale = isFilling ? Math.min(full, fit * MAX_START) : fit;
  const top = { scale, x: 0, y: 0 };
  return keepInside(top, page, box);
}

/** Brings a place of the page into the middle, as far as there is page around it. */
export function centerOn(
  zoom: Zoom,
  at: { x: number; y: number },
  page: Size,
  box: Size,
): Zoom {
  return keepInside(
    {
      scale: zoom.scale,
      x: box.width / 2 - at.x * zoom.scale,
      y: box.height / 2 - at.y * zoom.scale,
    },
    page,
    box,
  );
}
