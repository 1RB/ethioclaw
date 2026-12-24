/** Space left above what is scrolled to. */
const TOP_GAP = 12;
/** Closer than this counts as being at the end. */
const END_REACH = 160;
/** Scrolling down to here means following again. */
const FOLLOW_REACH = 8;
const STILL_MS = 120;
const GLIDE_MS = 280;
const MAX_WAIT_MS = 3_000;

export interface ScrollState {
  isAtEnd: boolean;
  isNearTop: boolean;
}

interface Anchor {
  element: Element;
  /** From the top of what is visible. */
  top: number;
}

/**
 * Decides where the thread is scrolled to. At the end it stays at the end, but
 * holds a long reply at its first line. Anywhere else, whatever is being read
 * stays where it is, no matter what loads, grows or goes above it. It works on
 * the elements directly, right after layout and before anything is painted.
 */
export class ScrollKeeper {
  private isFollowing = true;
  /** The reply whose first line following stops at. */
  private heldRowId: string | null = null;
  private anchors: Anchor[] = [];
  private lastTop = 0;
  /** Before whatever is changing right now. */
  private wasAtEnd = true;
  private lastScrollAt = 0;
  private isTouched = false;
  private readonly cleanUp: Array<() => void> = [];

  constructor(
    private readonly scroller: HTMLElement,
    private readonly content: HTMLElement,
    private readonly onChange: (state: ScrollState) => void,
  ) {
    const observer = new ResizeObserver(() => this.keep());
    observer.observe(scroller);
    observer.observe(content);

    const handleScroll = () => this.handleScroll();
    const handleTouch = ({ touches }: TouchEvent) => {
      this.isTouched = touches.length > 0;
    };
    scroller.addEventListener("scroll", handleScroll, { passive: true });
    for (const type of ["touchstart", "touchend", "touchcancel"] as const) {
      scroller.addEventListener(type, handleTouch, { passive: true });
    }
    this.cleanUp.push(() => {
      observer.disconnect();
      scroller.removeEventListener("scroll", handleScroll);
      for (const type of ["touchstart", "touchend", "touchcancel"] as const) {
        scroller.removeEventListener(type, handleTouch);
      }
    });
  }

  destroy(): void {
    this.cleanUp.forEach((clean) => clean());
  }

  /** Puts the position right after anything changed. */
  keep(): void {
    if (this.scroller.clientHeight === 0) return;
    if (this.isFollowing) this.moveTo(this.getFollowTop());
    else {
      const anchor = this.anchors.find(({ element }) => element.isConnected);
      if (anchor) {
        const moved = this.getTop(anchor.element) - anchor.top;
        if (Math.abs(moved) >= 0.5)
          this.moveTo(this.scroller.scrollTop + moved);
      }
    }
    this.remember();
  }

  toEnd({ isSmooth = false } = {}): void {
    this.heldRowId = null;
    if (isSmooth && this.getDistance() < 3 * this.scroller.clientHeight) {
      // Taken up again on arrival
      this.isFollowing = false;
      this.scroller.scrollTo({ top: this.getEnd(), behavior: "smooth" });
      return;
    }
    this.isFollowing = true;
    this.keep();
  }

  /**
   * For a message that was just added at the end: instead of jumping there, what
   * is above it glides up.
   */
  glideToEnd(): void {
    const before = this.scroller.scrollTop;
    this.toEnd();
    const distance = this.scroller.scrollTop - before;
    if (distance < 1 || distance > this.scroller.clientHeight / 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    this.content.animate(
      [{ transform: `translateY(${distance}px)` }, { transform: "none" }],
      { duration: GLIDE_MS, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
  }

  /** From now on, following goes no further than the first line of this reply. */
  hold(rowId: string): void {
    // One that is being read stays, whatever comes after it.
    if (this.isFollowing && this.wasAtEnd) this.heldRowId = rowId;
  }

  /** Shows an element, from its first line if it doesn't fit. */
  toElement(element: Element, place: "center" | "top"): void {
    const { height } = element.getBoundingClientRect();
    const room = this.scroller.clientHeight - height;
    const gap = place === "center" ? Math.max(TOP_GAP, room / 2) : TOP_GAP;
    this.isFollowing = false;
    this.moveTo(this.scroller.scrollTop + this.getTop(element) - gap);
    this.remember();
  }

  isNearTop(): boolean {
    return this.scroller.scrollTop < 1.5 * this.scroller.clientHeight;
  }

  isVisible(element: Element): boolean {
    const top = this.getTop(element);
    const { height } = element.getBoundingClientRect();
    const reach = Math.min(height / 2, 80);
    return top + height > reach && top < this.scroller.clientHeight - reach;
  }

  /** Whether everything from this element on fits on the screen. */
  fitsFrom(element: Element): boolean {
    const top = this.scroller.scrollTop + this.getTop(element);
    return this.content.offsetHeight - top <= this.scroller.clientHeight;
  }

  /** Resolves once nobody is scrolling, or at the very top, where nothing can move. */
  whenStill(): Promise<void> {
    const startedAt = performance.now();
    return new Promise((resolve) => {
      const check = () => {
        const now = performance.now();
        const isStill = !this.isTouched && now - this.lastScrollAt > STILL_MS;
        const isAtTop = this.scroller.scrollTop <= 0;
        if (isStill || isAtTop || now - startedAt > MAX_WAIT_MS) resolve();
        else setTimeout(check, 50);
      };
      check();
    });
  }

  private handleScroll(): void {
    const { scrollTop } = this.scroller;
    // Our own moves are known already.
    if (Math.abs(scrollTop - this.lastTop) < 0.5) return;
    this.lastScrollAt = performance.now();
    const distance = this.getDistance();
    const isDown = scrollTop > this.lastTop;
    // Bouncing back from past the end goes up, but is still the end.
    if (distance <= 1 || (isDown && distance <= FOLLOW_REACH)) {
      this.isFollowing = true;
      this.heldRowId = null;
    } else if (!isDown) {
      this.isFollowing = false;
    }
    this.remember();
  }

  private getTop(element: Element): number {
    // Against the content, so that a content on the move doesn't count.
    return (
      element.getBoundingClientRect().top -
      this.content.getBoundingClientRect().top -
      this.scroller.scrollTop
    );
  }

  private getEnd(): number {
    // Not scrollHeight: a bubble that moves in reaches below the content.
    return Math.max(0, this.content.offsetHeight - this.scroller.clientHeight);
  }

  private getDistance(): number {
    return this.getEnd() - this.scroller.scrollTop;
  }

  private getFollowTop(): number {
    const end = this.getEnd();
    const held =
      this.heldRowId &&
      this.content.querySelector(`[data-row="${CSS.escape(this.heldRowId)}"]`);
    if (!held) return end;
    return Math.min(
      end,
      Math.max(0, this.scroller.scrollTop + this.getTop(held) - TOP_GAP),
    );
  }

  private moveTo(top: number): void {
    if (Math.abs(this.scroller.scrollTop - top) >= 0.5) {
      this.scroller.scrollTop = top;
    }
    this.lastTop = this.scroller.scrollTop;
  }

  /** Notes what is being read: the first block in sight and the row it is in. */
  private remember(): void {
    this.lastTop = this.scroller.scrollTop;
    const distance = this.getEnd() - this.lastTop;
    this.wasAtEnd = distance <= FOLLOW_REACH;
    this.onChange({
      isAtEnd: distance <= END_REACH,
      isNearTop: this.isNearTop(),
    });
    // Following needs none, and this runs with every word that comes in.
    if (this.isFollowing) {
      this.anchors = [];
      return;
    }
    const row = this.findFirstInSight([
      ...this.content.querySelectorAll("[data-row]"),
    ]);
    const block =
      row && this.findFirstInSight([...row.querySelectorAll("[data-block]")]);
    this.anchors = [block, row].flatMap((element) =>
      element ? [{ element, top: this.getTop(element) }] : [],
    );
  }

  private findFirstInSight(elements: Element[]): Element | undefined {
    let low = 0;
    let high = elements.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      const element = elements[middle];
      const isAbove =
        element &&
        this.getTop(element) + element.getBoundingClientRect().height <= 0;
      if (isAbove) low = middle + 1;
      else high = middle;
    }
    return elements[low];
  }
}
