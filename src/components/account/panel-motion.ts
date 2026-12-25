/** Smaller differences are browser bars, not a keyboard. */
const MIN_KEYBOARD_PX = 120;
/** Below this the panel leaves out what it can do without. */
const SHORT_PX = 372;
const FOLLOW = "transform 380ms var(--ease-spring-ui)";
const DRAG_FROM_PX = 6;
const FLICK_PX_PER_MS = 0.5;
/** For when a page in the background doesn't run its transitions. */
const LONGEST_MOVE_MS = 600;

interface PanelElements {
  dialog: HTMLDialogElement;
  /** Has no height. Its place is the bottom of what is visible. */
  rail: HTMLElement;
  sheet: HTMLElement;
  /** The part of the sheet that scrolls if it doesn't fit. */
  scroller: HTMLElement;
  scrim: HTMLElement;
}

interface Drag {
  pointerId: number;
  x: number;
  y: number;
  /** Where the sheet was when the finger came down, which can be on its way. */
  from: number;
  isMoving: boolean;
  last: { offset: number; at: number };
  speed: number;
}

/**
 * Moves the panel like a sheet: up from the bottom, along with the keyboard and
 * under the finger. It writes to the elements directly, since a render per frame
 * would drop some. `data-state="open"` on the dialog is what the classes go by.
 */
export class PanelMotion {
  private readonly elements: PanelElements;
  private readonly cleanups: Array<() => void> = [];
  private closing: Promise<void> | null = null;
  private drag: Drag | null = null;
  private fullHeight = 0;
  private fullWidth = 0;

  constructor(
    elements: PanelElements,
    /** Asked for with a finger. Answer with `close`, or it goes back up. */
    private readonly onSwipedAway: () => void,
  ) {
    this.elements = elements;
    const { sheet, scroller } = elements;
    const viewport = window.visualViewport;
    const follow = () => this.follow(true);
    const observer = new ResizeObserver(() => this.updateTouch());
    observer.observe(scroller);
    viewport?.addEventListener("resize", follow);
    viewport?.addEventListener("scroll", follow);
    window.addEventListener("resize", follow);
    sheet.addEventListener("pointerdown", this.handleDown);
    sheet.addEventListener("pointermove", this.handleMove);
    sheet.addEventListener("pointerup", this.handleUp);
    sheet.addEventListener("pointercancel", this.handleUp);
    this.cleanups.push(() => {
      observer.disconnect();
      viewport?.removeEventListener("resize", follow);
      viewport?.removeEventListener("scroll", follow);
      window.removeEventListener("resize", follow);
      sheet.removeEventListener("pointerdown", this.handleDown);
      sheet.removeEventListener("pointermove", this.handleMove);
      sheet.removeEventListener("pointerup", this.handleUp);
      sheet.removeEventListener("pointercancel", this.handleUp);
    });
  }

  destroy(): void {
    this.cleanups.forEach((cleanup) => cleanup());
  }

  /** All of it happens before this returns, so a phone brings up its keyboard. */
  open(field: HTMLElement | null): void {
    const { dialog, sheet } = this.elements;
    // Just below the edge, so that it shows from the first frame. It leaves
    // further than that, for its shadow
    const isStill = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!isStill.matches) sheet.style.translate = "0 calc(100% + var(--gap))";
    dialog.showModal();
    this.follow(false);
    this.updateTouch();
    // The transition needs a first position to start from
    sheet.getBoundingClientRect();
    dialog.dataset.state = "open";
    sheet.style.removeProperty("translate");
    if (!field) return;
    // Safari would shift the page to reach a field that is still below the edge
    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    if (isTouch) field.style.transform = "translateY(-100vh)";
    field.focus({ preventScroll: true });
    if (isTouch) {
      requestAnimationFrame(() => field.style.removeProperty("transform"));
    }
  }

  /** Resolves once it is off the screen and the dialog is closed. */
  close(): Promise<void> {
    this.closing ??= this.moveAway().finally(() => {
      this.closing = null;
    });
    return this.closing;
  }

  /** Runs what makes the panel taller or shorter, and has its top ease there. */
  change(render: () => void): void {
    const { dialog, rail, sheet } = this.elements;
    const { height } = sheet.getBoundingClientRect();
    const railTop =
      rail.getBoundingClientRect().top - dialog.getBoundingClientRect().top;
    render();
    const grown = sheet.getBoundingClientRect().height - height;
    if (!dialog.open || grown === 0) return;
    const { transform } = rail.style;
    rail.style.transition = "none";
    rail.style.transform = `translateY(${railTop + grown}px)`;
    rail.getBoundingClientRect();
    rail.style.transition = FOLLOW;
    rail.style.transform = transform;
  }

  private async moveAway(): Promise<void> {
    const { dialog, sheet, scrim } = this.elements;
    this.drag = null;
    delete dialog.dataset.dragging;
    delete dialog.dataset.state;
    sheet.style.removeProperty("translate");
    scrim.style.removeProperty("opacity");
    await Promise.race([
      Promise.allSettled(
        [sheet, scrim]
          .flatMap((element) => element.getAnimations())
          .map(({ finished }) => finished),
      ),
      new Promise((resolve) => setTimeout(resolve, LONGEST_MOVE_MS)),
    ]);
    sheet.style.removeProperty("transition-duration");
    dialog.close();
  }

  /** Browsers report a keyboard in one step or a few, so the panel eases there. */
  private follow(isEased: boolean): void {
    const { dialog, rail, sheet } = this.elements;
    const viewport = window.visualViewport;
    if (!dialog.open || (viewport && viewport.scale > 1.01)) return;
    const height = viewport?.height ?? window.innerHeight;
    if (window.innerWidth !== this.fullWidth) {
      this.fullWidth = window.innerWidth;
      this.fullHeight = 0;
    }
    this.fullHeight = Math.max(this.fullHeight, window.innerHeight);

    const top = viewport?.offsetTop ?? 0;
    const railTop =
      rail.getBoundingClientRect().top - dialog.getBoundingClientRect().top;
    const sheetHeight = sheet.offsetHeight;
    dialog.style.transform = top > 0 ? `translateY(${top}px)` : "";
    dialog.style.setProperty("--visible-height", `${height}px`);
    dialog.toggleAttribute("data-short", height < SHORT_PX);
    dialog.toggleAttribute(
      "data-keyboard",
      this.fullHeight - height > MIN_KEYBOARD_PX,
    );
    rail.style.transition = "none";
    if (isEased) {
      // It may have just got taller or shorter. Its top goes on from where it was
      const grown = sheet.offsetHeight - sheetHeight;
      rail.style.transform = `translateY(${railTop + grown}px)`;
      rail.getBoundingClientRect();
      rail.style.transition = FOLLOW;
    }
    rail.style.transform = `translateY(${height}px)`;
  }

  /** A sheet that has to scroll can only be pulled down by its top. */
  private updateTouch(): void {
    const { scroller } = this.elements;
    const isTooLong = scroller.scrollHeight > scroller.clientHeight + 1;
    scroller.style.touchAction = isTooLong ? "pan-y" : "none";
  }

  private getOffset(): number {
    const { sheet, rail } = this.elements;
    const home = sheet.offsetTop + rail.getBoundingClientRect().top;
    return sheet.getBoundingClientRect().top - home;
  }

  private readonly handleDown = (event: PointerEvent): void => {
    if (event.pointerType === "mouse" || !event.isPrimary) return;
    if (this.closing || !this.elements.dialog.dataset.state) return;
    const { target } = event;
    if (target instanceof Element && target.closest("input")) return;
    const { pointerId, clientX: x, clientY: y } = event;
    const from = this.getOffset();
    this.drag = {
      pointerId,
      x,
      y,
      from,
      isMoving: false,
      last: { offset: from, at: event.timeStamp },
      speed: 0,
    };
  };

  private readonly handleMove = (event: PointerEvent): void => {
    const { drag } = this;
    if (drag?.pointerId !== event.pointerId) return;
    const { dialog, sheet, scrim } = this.elements;
    const down = event.clientY - drag.y;
    if (!drag.isMoving) {
      const across = Math.abs(event.clientX - drag.x);
      if (Math.max(Math.abs(down), across) < DRAG_FROM_PX) return;
      if (across > Math.abs(down)) {
        this.drag = null;
        return;
      }
      drag.isMoving = true;
      drag.y = event.clientY;
      drag.from = this.getOffset();
      drag.last.offset = drag.from;
      dialog.dataset.dragging = "";
      // The button under the finger isn't pressed any more
      sheet.setPointerCapture(event.pointerId);
    }
    const pulled = drag.from + event.clientY - drag.y;
    const offset = pulled < 0 ? -Math.sqrt(-pulled) : pulled;
    const elapsed = event.timeStamp - drag.last.at;
    if (elapsed > 0) {
      const speed = (offset - drag.last.offset) / elapsed;
      drag.speed = drag.speed * 0.4 + speed * 0.6;
      drag.last = { offset, at: event.timeStamp };
    }
    sheet.style.translate = `0 ${offset}px`;
    const share = Math.max(0, offset) / sheet.offsetHeight;
    scrim.style.opacity = String(1 - Math.min(1, share));
  };

  private readonly handleUp = (event: PointerEvent): void => {
    const { drag } = this;
    if (drag?.pointerId !== event.pointerId) return;
    this.drag = null;
    if (!drag.isMoving) return;
    const { dialog, sheet, scrim } = this.elements;
    const { offset, at } = drag.last;
    // Held still before letting go
    const speed = event.timeStamp - at > 80 ? 0 : drag.speed;
    const height = sheet.offsetHeight;
    const isAway =
      event.type === "pointerup" &&
      offset > 0 &&
      speed > -0.1 &&
      (offset > height * 0.35 || speed > FLICK_PX_PER_MS);
    delete dialog.dataset.dragging;
    if (isAway) {
      const time = (height - offset) / Math.max(speed, 1.2);
      sheet.style.transitionDuration = `${Math.min(240, Math.max(120, time))}ms`;
      this.onSwipedAway();
      if (this.closing) return;
      sheet.style.removeProperty("transition-duration");
    }
    sheet.style.removeProperty("translate");
    scrim.style.removeProperty("opacity");
  };
}
