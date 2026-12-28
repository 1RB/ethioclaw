import type { PageStep } from "./step-queue";
import type { Zoom } from "./zoom";

/** Less is a tap, also with a finger that isn't still. */
const TOLERANCE = { mouse: 4, touch: 9 };
/** A finger that rests this long takes hold of what is under it. */
const HOLD_MS = 350;
/** The wheel comes in many small bits, which go together. */
const WHEEL_MS = 60;
const LINE_PX = 32;

interface Point {
  x: number;
  y: number;
}

export interface PageGestures {
  /** Without control they can only look closer. */
  hasControl: () => boolean;
  getZoom: () => Zoom;
  /** Moves the page in its box and says how much of the way was left over. */
  pan: (dx: number, dy: number) => Point;
  zoom: (factor: number, at: Point) => void;
  act: (step: PageStep) => void;
  /** Shows where a finger or the mouse pressed, in pixels of the page. */
  press: (at: Point, isHeld: boolean) => void;
}

/** What fingers, a mouse and a wheel do on the picture of a page. */
export function bindPageGestures(
  box: HTMLElement,
  gestures: PageGestures,
): () => void {
  const { hasControl, getZoom, pan, zoom, act, press } = gestures;
  const fingers = new Map<number, Point>();
  let start: Point | null = null;
  let isMoving = false;
  let isHolding = false;
  let hold: ReturnType<typeof setTimeout> | undefined;
  let pinch: { distance: number; at: Point } | null = null;
  let wheel: { dx: number; dy: number; at: Point } | null = null;
  let wheelTimer: ReturnType<typeof setTimeout> | undefined;

  const locate = ({ clientX, clientY }: MouseEvent): Point => {
    const { left, top } = box.getBoundingClientRect();
    return { x: clientX - left, y: clientY - top };
  };
  const toPage = ({ x, y }: Point): Point => {
    const { scale, ...offset } = getZoom();
    const clamp = (value: number) => Math.max(0, Math.round(value));
    return {
      x: clamp((x - offset.x) / scale),
      y: clamp((y - offset.y) / scale),
    };
  };
  const scroll = (dx: number, dy: number, at: Point) => {
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
    act({ type: "scroll", ...toPage(at), dx, dy });
  };
  const readPinch = () => {
    const [a, b] = [...fingers.values()];
    if (!a || !b) return null;
    return {
      distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
      at: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
    };
  };
  const reset = () => {
    clearTimeout(hold);
    start = null;
    isMoving = false;
    isHolding = false;
  };

  const handleDown = (event: PointerEvent) => {
    if (event.button > 0) return;
    const at = locate(event);
    box.setPointerCapture(event.pointerId);
    fingers.set(event.pointerId, at);
    if (fingers.size > 1) {
      reset();
      pinch = readPinch();
      return;
    }
    start = at;
    if (event.pointerType === "mouse" || !hasControl()) return;
    hold = setTimeout(() => {
      isHolding = true;
      press(toPage(at), true);
    }, HOLD_MS);
  };

  const handleMove = (event: PointerEvent) => {
    const before = fingers.get(event.pointerId);
    if (!before) return;
    const at = locate(event);
    fingers.set(event.pointerId, at);
    if (pinch) {
      const now = readPinch();
      if (!now) return;
      zoom(now.distance / pinch.distance, now.at);
      pan(now.at.x - pinch.at.x, now.at.y - pinch.at.y);
      pinch = now;
      return;
    }
    if (!start) return;
    const isMouse = event.pointerType === "mouse";
    const distance = Math.hypot(at.x - start.x, at.y - start.y);
    if (!isMoving) {
      if (distance < (isMouse ? TOLERANCE.mouse : TOLERANCE.touch)) return;
      isMoving = true;
      clearTimeout(hold);
    }
    // With the mouse, or after holding, it moves something on the page.
    if (hasControl() && (isMouse || isHolding)) return;
    const [dx, dy] = [at.x - before.x, at.y - before.y];
    const left = pan(dx, dy);
    if (!hasControl()) return;
    const { scale } = getZoom();
    scroll(-left.x / scale, -left.y / scale, start);
  };

  const handleUp = (event: PointerEvent) => {
    const at = locate(event);
    const isKnown = fingers.delete(event.pointerId);
    if (pinch) {
      // The finger that stays doesn't go on with anything
      if (fingers.size < 2) pinch = null;
      return reset();
    }
    const from = start;
    const wasDrag = isMoving && (event.pointerType === "mouse" || isHolding);
    const wasTap = !isMoving;
    reset();
    if (!isKnown || !from || !hasControl()) return;
    if (wasTap) {
      const place = toPage(from);
      press(place, false);
      act({ type: "click", ...place });
    } else if (wasDrag) {
      const [a, b] = [toPage(from), toPage(at)];
      press(b, false);
      act({ type: "drag", ...a, toX: b.x, toY: b.y });
    }
  };

  const handleCancel = ({ pointerId }: PointerEvent) => {
    fingers.delete(pointerId);
    pinch = null;
    reset();
  };

  const handleDouble = (event: MouseEvent) => {
    // Impatient fingers tap twice without meaning it
    const isMouse =
      event instanceof PointerEvent ? event.pointerType === "mouse" : true;
    if (!hasControl() || !isMouse) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;
    act({ type: "click", ...toPage(locate(event)), count: 2 });
  };
  const handleMenu = (event: MouseEvent) => {
    event.preventDefault();
    if (event instanceof PointerEvent && event.pointerType !== "mouse") return;
    if (!hasControl()) return;
    const place = toPage(locate(event));
    press(place, false);
    act({ type: "click", ...place, button: "right" });
  };

  const handleWheel = (event: WheelEvent) => {
    event.preventDefault();
    const at = locate(event);
    // As trackpads report a pinch
    if (event.ctrlKey) return zoom(Math.exp(-event.deltaY / 100), at);
    if (!hasControl()) return void pan(-event.deltaX, -event.deltaY);
    const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? LINE_PX : 1;
    wheel = {
      dx: (wheel?.dx ?? 0) + event.deltaX * unit,
      dy: (wheel?.dy ?? 0) + event.deltaY * unit,
      at,
    };
    wheelTimer ??= setTimeout(() => {
      wheelTimer = undefined;
      if (wheel) scroll(wheel.dx, wheel.dy, wheel.at);
      wheel = null;
    }, WHEEL_MS);
  };

  box.addEventListener("pointerdown", handleDown);
  box.addEventListener("pointermove", handleMove);
  box.addEventListener("pointerup", handleUp);
  box.addEventListener("pointercancel", handleCancel);
  box.addEventListener("dblclick", handleDouble);
  box.addEventListener("contextmenu", handleMenu);
  box.addEventListener("wheel", handleWheel, { passive: false });
  return () => {
    reset();
    clearTimeout(wheelTimer);
    box.removeEventListener("pointerdown", handleDown);
    box.removeEventListener("pointermove", handleMove);
    box.removeEventListener("pointerup", handleUp);
    box.removeEventListener("pointercancel", handleCancel);
    box.removeEventListener("dblclick", handleDouble);
    box.removeEventListener("contextmenu", handleMenu);
    box.removeEventListener("wheel", handleWheel);
  };
}
