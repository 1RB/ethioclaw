import { bindHold } from "@ui-sdk/core";
import { createVelocityTracker, rubberBand } from "@ui-sdk/core/gesture";

const HOLD_MS = 400;
/** The bubble only gives way once it's more than a tap. */
const PRESS_MS = 100;
const TOLERANCE = 10;
/** Swipes that start here belong to iOS's own way back. */
const EDGE = 24;
const ARM_AT = 56;
const MAX_SHIFT = 80;
/** A flick replies before it gets to ARM_AT. In px, and px per ms. */
const FLICK_FROM = 24;
const FLICK_SPEED = 0.5;
const TAP_MS = 250;
const DOUBLE_TAP_MS = 300;
const DOUBLE_TAP_REACH = 24;

const FIELDS =
  'input, textarea, select, label, summary, [role="checkbox"], [role="switch"], [contenteditable="true"]';
const BUTTONS = 'button, [role="button"]';

/**
 * A quote or a photo in a bubble is a button that can still be held or swiped.
 * On a card, a press on a button is only ever for that button.
 */
function isControl(target: Element, el: HTMLElement): boolean {
  return (
    target.closest(FIELDS) !== null ||
    (el.dataset.approvalId !== undefined && target.closest(BUTTONS) !== null)
  );
}

export interface MessageGestureHandlers {
  /** Each is null while it doesn't apply to the bubble. */
  onHold: (() => void) | null;
  onSwipe: (() => void) | null;
  onDoubleTap: (() => void) | null;
}

interface Touch {
  id: number;
  x: number;
  y: number;
  at: number;
  phase: "pending" | "swiping" | "over";
  canSwipe: boolean;
  canDoubleTap: boolean;
  /** Where the bubble was when the swipe took over, if it was still on its way back. */
  from: number;
  shift: number;
  isArmed: boolean;
}

function isInSideScroller(target: Element, el: HTMLElement): boolean {
  for (
    let node: Element | null = target;
    node && node !== el;
    node = node.parentElement
  ) {
    if (
      node.scrollWidth > node.clientWidth &&
      /auto|scroll/.test(getComputedStyle(node).overflowX)
    ) {
      return true;
    }
  }
  return false;
}

function getShift(el: HTMLElement): number {
  const { transform } = getComputedStyle(el);
  return transform === "none" ? 0 : new DOMMatrixReadOnly(transform).m41;
}

/**
 * Hold, swipe to reply and double-tap on one bubble, for fingers and pens. All of
 * it goes straight to the element's style, so a moving finger renders nothing.
 * Scrolling wins over everything: `touch-action` leaves it to the browser, which
 * then cancels the pointer.
 */
export function bindMessageGestures(
  el: HTMLElement,
  arrow: HTMLElement,
  getHandlers: () => MessageGestureHandlers,
): () => void {
  let touch: Touch | null = null;
  let pressTimer: ReturnType<typeof setTimeout> | undefined;
  let lastTap: { at: number; x: number; y: number } | null = null;
  const speed = createVelocityTracker();

  const release = () => {
    clearTimeout(pressTimer);
    delete el.dataset.pressed;
  };

  const show = (shift: number, isArmed: boolean) => {
    el.style.transform = shift === 0 ? "" : `translateX(${shift}px)`;
    const progress = Math.min(1, Math.max(0, (shift - 16) / (ARM_AT - 16)));
    arrow.style.opacity = String(progress);
    // It sits inside the bubble's box, so it is held back while the bubble moves on.
    arrow.style.transform = `translateX(${-shift}px) scale(${0.7 + 0.3 * progress})`;
    arrow.toggleAttribute("data-armed", isArmed);
  };

  const settle = () => {
    el.style.transition =
      "scale 120ms var(--ease-out), transform 410ms var(--spring-ui)";
    arrow.style.transition =
      "opacity 120ms var(--ease-out), transform 410ms var(--spring-ui)";
    show(0, false);
  };

  const removeHold = bindHold(el, {
    delay: HOLD_MS,
    tolerance: TOLERANCE,
    keys: [],
    onPress: ({ event, input }) => {
      const { target } = event;
      if (
        input === "mouse" ||
        !getHandlers().onHold ||
        (target instanceof Element && isControl(target, el))
      ) {
        return false;
      }
      pressTimer = setTimeout(() => (el.dataset.pressed = ""), PRESS_MS);
    },
    onHold: () => {
      release();
      // A second finger or a swipe means something else.
      if (touch?.phase !== "pending") return;
      touch.phase = "over";
      navigator.vibrate?.(10);
      getHandlers().onHold?.();
    },
    onEnd: release,
  });

  const handleMove = (event: PointerEvent) => {
    if (event.pointerId !== touch?.id || touch.phase === "over") return;
    const dx = event.clientX - touch.x;
    const dy = event.clientY - touch.y;
    speed.add(event.timeStamp, event.clientX);

    if (touch.phase === "pending") {
      if (Math.hypot(dx, dy) <= TOLERANCE) return;
      release();
      if (!touch.canSwipe || dx < 0 || dx <= 2 * Math.abs(dy)) {
        touch.phase = "over";
        return;
      }
      touch.phase = "swiping";
      touch.from = getShift(el) - TOLERANCE;
      el.style.transition = "none";
      arrow.style.transition = "none";
    }

    const pulled = Math.max(0, dx + touch.from);
    touch.shift =
      pulled <= ARM_AT
        ? pulled
        : ARM_AT + rubberBand(pulled - ARM_AT, MAX_SHIFT - ARM_AT);
    const isArmed = pulled >= ARM_AT;
    if (isArmed && !touch.isArmed) navigator.vibrate?.(10);
    touch.isArmed = isArmed;
    show(touch.shift, isArmed);
  };

  const stopFollowing = () => {
    document.removeEventListener("pointermove", handleMove);
    document.removeEventListener("pointerup", handleUp);
    document.removeEventListener("pointercancel", handleCancel);
    document.removeEventListener("pointerdown", handleOther, true);
    touch = null;
  };

  function handleUp(event: PointerEvent) {
    if (event.pointerId !== touch?.id) return;
    const { phase, x, y, at, shift, isArmed, canDoubleTap } = touch;
    stopFollowing();

    if (phase === "swiping") {
      const isFlick =
        shift >= FLICK_FROM && speed.velocity(event.timeStamp) >= FLICK_SPEED;
      settle();
      if (isArmed || isFlick) getHandlers().onSwipe?.();
      return;
    }

    const isTap =
      phase === "pending" && canDoubleTap && event.timeStamp - at < TAP_MS;
    if (!isTap) {
      lastTap = null;
      return;
    }
    const isSecond =
      lastTap !== null &&
      event.timeStamp - lastTap.at < DOUBLE_TAP_MS &&
      Math.hypot(x - lastTap.x, y - lastTap.y) < DOUBLE_TAP_REACH;
    lastTap = isSecond ? null : { at: event.timeStamp, x, y };
    if (isSecond) getHandlers().onDoubleTap?.();
  }

  function handleCancel(event: PointerEvent) {
    if (event.pointerId !== touch?.id) return;
    const { phase } = touch;
    stopFollowing();
    release();
    lastTap = null;
    if (phase === "swiping") settle();
  }

  /** A second finger is a pinch. */
  function handleOther(event: PointerEvent) {
    if (!touch || event.pointerId === touch.id) return;
    const { phase } = touch;
    touch.phase = "over";
    release();
    lastTap = null;
    if (phase === "swiping") settle();
  }

  const handleDown = (event: PointerEvent) => {
    const { target, pointerType, isPrimary, clientX, clientY } = event;
    if (pointerType === "mouse" || !isPrimary || touch) return;
    if (!(target instanceof Element) || isControl(target, el)) return;

    const handlers = getHandlers();
    const isLink = target.closest("a") !== null;
    const isButton = target.closest(BUTTONS) !== null;
    speed.reset();
    speed.add(event.timeStamp, clientX);
    touch = {
      id: event.pointerId,
      x: clientX,
      y: clientY,
      at: event.timeStamp,
      phase: "pending",
      canSwipe:
        handlers.onSwipe !== null &&
        clientX >= EDGE &&
        !isLink &&
        !isInSideScroller(target, el),
      canDoubleTap: handlers.onDoubleTap !== null && !isLink && !isButton,
      from: 0,
      shift: 0,
      isArmed: false,
    };
    document.addEventListener("pointermove", handleMove);
    document.addEventListener("pointerup", handleUp);
    document.addEventListener("pointercancel", handleCancel);
    document.addEventListener("pointerdown", handleOther, true);
  };

  el.addEventListener("pointerdown", handleDown);

  return () => {
    removeHold();
    release();
    stopFollowing();
    el.removeEventListener("pointerdown", handleDown);
  };
}
