import { mayRoomGlide, tellRowsShift } from "../store/thread-signals";
import { isCardAboutToMove } from "./card-move";
import type { CardStage } from "./card-stage";
import { getDrift } from "./drift";
import { glide, hasReducedMotion } from "./glide";

/** Space left between the header and what is scrolled to. */
const TOP_GAP = 12;
/** Closer than this counts as being at the end. */
const END_REACH = 160;
/** Scrolling down to here means following again. */
const FOLLOW_REACH = 8;
const STILL_MS = 120;
/** Less than this is a browser bar or a line of text, not a keyboard. */
const MIN_KEYBOARD = 120;
/** After opening, cards and pictures still find their size. */
const SETTLE_MS = 1_500;
/** Scroll events this soon after the wheel or a key are the user's. */
const INPUT_MS = 200;
const SCROLL_KEY = /^(Arrow|Page|Home|End)/;
const MAX_WAIT_MS = 3_000;
/** How far the arrow to the end reaches up, also where it stands above Stop. */
const CORNER = 108;
/** The buttons of a request that waits, and the cat on it. */
export const DECIDE_BUTTONS = "[data-decide]";
const CAT = ".card-cat";
/** A card stays where it is even if this much then is below the end. */
const TIGHT = 22;
/** What is left of the free line at the end if more goes into it. */
const MIN_FREE = 12;
/** Heights of the cat until it is above the header too, not only behind it. */
const OUT_OF_SIGHT = 2.4;

export interface ScrollState {
  isAtEnd: boolean;
  isNearTop: boolean;
}

interface Anchor {
  element: Element;
  /** From the top of what is visible. */
  top: number;
  /** To the end of the thread. Changes only with what is in it. */
  toEnd: number;
}

/**
 * Decides where the thread is scrolled to. At the end it stays at the end, but
 * holds a long reply at its first line. Anywhere else, whatever is being read
 * stays where it is, no matter what loads, grows or goes above it. It works on
 * the elements directly, right after layout and before anything is painted. The
 * position is always right at once, and the rows glide to where it puts them.
 */
export class ScrollKeeper {
  private isFollowing = true;
  /** Where a smooth way to the end leads. The end can move on meanwhile. */
  private heading: number | null = null;
  /** The reply whose first line following stops at. */
  private heldRowId: string | null = null;
  private anchors: Anchor[] = [];
  private lastTop = 0;
  private lastRoom = 0;
  private lastWidth = 0;
  private lastHeight = 0;
  private openedAt = Infinity;
  /** Before whatever is changing right now. */
  private wasAtEnd = true;
  private lastScrollAt = 0;
  private lastInputAt = 0;
  private isTouched = false;
  /**
   * A card that waits or was answered, how much of what is below it is in sight,
   * and how much of that may be out of sight before the end is shown again.
   */
  private tail: { card: Element; height: number; hidden: number } | null = null;
  /**
   * What is empty below it until something comes that needs it. With less than
   * nothing, the end is that much closer to the field.
   */
  private spare = 0;
  /** How much closer to the field the end can be. */
  private tight = TIGHT;
  /** How much of the top the header covers. The content starts below it. */
  private covered = 0;
  /** The same for the end and the composer. */
  private coveredBelow = 0;
  private readonly cleanUp: Array<() => void> = [];

  constructor(
    private readonly scroller: HTMLElement,
    private readonly content: HTMLElement,
    /** At the end of the content, with one child per row. */
    private readonly rows: HTMLElement,
    private readonly onChange: (state: ScrollState) => void,
  ) {
    this.measureCover();
    const observer = new ResizeObserver(() => this.keep());
    observer.observe(scroller);
    // With its padding, which grows with the composer
    observer.observe(content, { box: "border-box" });
    // While they are lower than the screen, the content stays as high as it is.
    observer.observe(rows);

    const handleScroll = () => this.handleScroll();
    const handleTouch = ({ touches }: TouchEvent) => {
      this.isTouched = touches.length > 0;
      if (this.isTouched) this.heading = null;
    };
    const handleInput = () => {
      this.lastInputAt = performance.now();
      this.heading = null;
    };
    const handleKey = ({ key }: KeyboardEvent) => {
      if (SCROLL_KEY.test(key)) handleInput();
    };
    scroller.addEventListener("scroll", handleScroll, { passive: true });
    scroller.addEventListener("wheel", handleInput, { passive: true });
    scroller.addEventListener("keydown", handleKey);
    for (const type of ["touchstart", "touchend", "touchcancel"] as const) {
      scroller.addEventListener(type, handleTouch, { passive: true });
    }
    this.cleanUp.push(() => {
      observer.disconnect();
      scroller.removeEventListener("scroll", handleScroll);
      scroller.removeEventListener("wheel", handleInput);
      scroller.removeEventListener("keydown", handleKey);
      for (const type of ["touchstart", "touchend", "touchcancel"] as const) {
        scroller.removeEventListener(type, handleTouch);
      }
    });
  }

  destroy(): void {
    this.cleanUp.forEach((clean) => clean());
  }

  /** Starts at the first new message if they don't all fit, or else at the end. */
  open(firstNew: Element | null): void {
    this.openedAt = performance.now();
    if (firstNew && !this.fitsFrom(firstNew)) this.toElement(firstNew, "top");
    else this.toEnd();
  }

  /** Puts the position right after anything changed. */
  keep(): void {
    if (this.scroller.clientHeight === 0 || isCardAboutToMove()) return;
    this.measureCover();
    const anchor = this.getAnchor();
    const isSameWidth = this.scroller.clientWidth === this.lastWidth;
    const lostRoom = this.lastRoom - this.scroller.clientHeight;
    const isKeyboard = this.isKeyboard();
    if (this.isFollowing) {
      // Where only the room changes, such as for a line someone types, the rows
      // are simply there, unless a finger asked for it.
      const hasChanged =
        anchor &&
        isSameWidth &&
        performance.now() - this.openedAt > SETTLE_MS &&
        (Math.abs(this.getToEnd(anchor.element) - anchor.toEnd) >= 0.5 ||
          mayRoomGlide());
      this.moveTo(this.getFollowTop());
      if (hasChanged) this.glideFrom(anchor, isKeyboard);
    } else if (anchor && isKeyboard && this.heading === null) {
      // The last line in sight is the one being answered, so it stays.
      // From where it was: with more room, the browser may have moved it too.
      this.moveTo(this.lastTop + lostRoom);
      if (mayRoomGlide()) this.glideFrom(anchor, true);
    } else if (anchor) {
      const moved = this.getTop(anchor.element) - anchor.top;
      if (Math.abs(moved) >= 0.5) {
        this.moveTo(this.scroller.scrollTop + moved);
        // That ended the smooth way there.
        if (this.heading !== null) return this.toEnd();
      }
    }
    this.remember();
  }

  /**
   * Puts the thread in place for a card that has another height now. If the person
   * answered it, its bottom edge stays where it was seen, under their finger: what
   * is above comes down to it, and what it leaves empty below stays so for now.
   */
  readonly placeCard: CardStage["place"] = (answered) => {
    if (!answered) return this.keep();
    this.measureCover();
    const { card, bottom } = answered;
    const { top } = this.scroller.getBoundingClientRect();
    const isSeen =
      bottom > top + this.covered &&
      bottom <= top + this.covered + this.getRoom() + 1;
    if (!isSeen) return this.keep();

    const wanted =
      this.scroller.scrollTop + card.getBoundingClientRect().bottom - bottom;
    const missing = wanted - (this.getEnd() - this.spare);
    this.heldRowId = null;
    // Something long below it goes out of sight, rather than push it up
    if (missing < -END_REACH) this.isFollowing = false;
    if (this.isFollowing) {
      this.tail = {
        card,
        height: this.getTail(card) + missing,
        hidden: Math.max(this.tight, -missing),
      };
      this.moveTo(this.getFollowTop());
    } else {
      this.setSpare(Math.max(0, missing));
      this.moveTo(wanted);
    }
    this.remember();
  };

  toEnd({ isSmooth = false } = {}): void {
    this.measureCover();
    this.tail = null;
    this.heldRowId = null;
    if (
      isSmooth &&
      !hasReducedMotion() &&
      this.getDistance() < 3 * this.scroller.clientHeight
    ) {
      // Taken up again on arrival
      this.isFollowing = false;
      this.heading = this.getEnd();
      this.scroller.scrollTo({ top: this.heading, behavior: "smooth" });
      return;
    }
    this.heading = null;
    this.isFollowing = true;
    const anchor = this.getAnchor();
    this.moveTo(this.getFollowTop());
    if (anchor) this.glideFrom(anchor);
    this.remember();
  }

  /** From now on, following goes no further than the first line of this reply. */
  hold(rowId: string): void {
    // One that is being read stays, whatever comes after it.
    if (this.isFollowing && this.wasAtEnd) this.heldRowId = rowId;
  }

  /** Shows an element, from its first line if it doesn't fit. */
  toElement(element: Element, place: "center" | "top"): void {
    this.measureCover();
    const { height } = element.getBoundingClientRect();
    const room = this.getRoom() - height;
    const gap =
      this.covered +
      (place === "center" ? Math.max(TOP_GAP, room / 2) : TOP_GAP);
    this.isFollowing = false;
    this.heading = null;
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
    return (
      top + height > this.covered + reach &&
      top < this.covered + this.getRoom() - reach
    );
  }

  /** Whether it is where the arrow to the end stands. */
  isInCorner(element: Element): boolean {
    const top = this.getTop(element);
    const bottom = this.covered + this.getRoom();
    const { height } = element.getBoundingClientRect();
    return top < bottom && top + height > bottom - CORNER;
  }

  /** Whether everything from this element on fits on the screen. */
  fitsFrom(element: Element): boolean {
    this.measureCover();
    const top = this.scroller.scrollTop + this.getTop(element);
    const room = this.scroller.clientHeight - this.covered;
    return this.content.offsetHeight - top <= room;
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
    // This can come before the observer noticed that the composer grew
    this.measureCover();
    const { scrollTop } = this.scroller;
    // Our own moves are known already.
    if (Math.abs(scrollTop - this.lastTop) < 0.5) return;
    // Where the content shrinks or the room grows, the browser moves it too.
    const hasNewSize =
      this.content.offsetHeight !== this.lastHeight ||
      this.scroller.clientHeight !== this.lastRoom;
    const isInput =
      this.isTouched || performance.now() - this.lastInputAt < INPUT_MS;
    const isOurs =
      (this.isFollowing && hasNewSize) ||
      (this.heading === null && this.isKeyboard());
    if (isOurs && !isInput) return this.keep();

    this.lastScrollAt = performance.now();
    if (this.heading !== null && scrollTop >= this.heading - 1) {
      this.remember();
      return this.toEnd();
    }
    const distance = this.getDistance();
    const isDown = scrollTop > this.lastTop;
    // Bouncing back from past the end goes up, but is still the end.
    if (distance <= 1 || (isDown && distance <= FOLLOW_REACH)) {
      this.isFollowing = true;
      this.heading = null;
      this.heldRowId = null;
    } else if (!isDown) {
      this.isFollowing = false;
    }
    this.remember();
  }

  /** Lets the rows start where they were, so that nothing jumps. */
  private glideFrom({ element, top }: Anchor, isKeyboard = false): void {
    const distance = top - this.getTop(element);
    tellRowsShift(distance);
    // Further would be a blur. A keyboard takes the field along just as far.
    const isFar =
      !isKeyboard && Math.abs(distance) > this.scroller.clientHeight;
    if (!isFar && !this.isTouched) glide(this.rows, distance);
  }

  /** Whether the room changed since the last time as only a keyboard does it. */
  private isKeyboard(): boolean {
    return (
      this.scroller.clientWidth === this.lastWidth &&
      Math.abs(this.lastRoom - this.scroller.clientHeight) > MIN_KEYBOARD
    );
  }

  /** How high the part is that nothing covers. */
  private getRoom(): number {
    return this.scroller.clientHeight - this.covered - this.coveredBelow;
  }

  private measureCover(): void {
    const { paddingTop, paddingBottom } = getComputedStyle(this.content);
    this.covered = parseFloat(paddingTop) || 0;
    this.coveredBelow = parseFloat(paddingBottom) || 0;
    const free = parseFloat(getComputedStyle(this.rows).paddingBottom) || 0;
    // As high as a line, also of larger text
    this.tight = Math.max(TIGHT, free - MIN_FREE);
  }

  private getAnchor(): Anchor | undefined {
    return this.anchors.find(({ element }) => element.isConnected);
  }

  private getToEnd(element: Element): number {
    // Against the rows and without its own way, so that a glide doesn't count
    return (
      this.rows.getBoundingClientRect().bottom -
      element.getBoundingClientRect().top +
      getDrift(element)
    );
  }

  private getTop(element: Element): number {
    return (
      this.content.getBoundingClientRect().height -
      this.coveredBelow -
      this.spare -
      this.getToEnd(element) -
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

  private getTail(card: Element): number {
    return (
      this.rows.getBoundingClientRect().bottom -
      card.getBoundingClientRect().bottom +
      getDrift(card)
    );
  }

  /** Moves the end away from the field, or closer to it. */
  private setSpare(height: number): void {
    if (Math.abs(this.spare - height) < 0.5) return;
    this.spare = height;
    this.rows.style.marginBottom = height === 0 ? "" : `${height}px`;
  }

  /**
   * The end, or a little above it while an answered card stays where it is. What
   * comes after that first takes the room it left.
   */
  private getEndTop(): number {
    const { tail } = this;
    const spare = tail ? tail.height - this.getTail(tail.card) : 0;
    const isOver = !tail?.card.isConnected || spare < -tail.hidden - 0.5;
    if (isOver) this.tail = null;
    // A little closer to the field is fine, also where nothing can be scrolled
    const room = isOver ? 0 : Math.max(-this.tight, spare);
    this.setSpare(room);
    return this.getEnd() + (isOver ? 0 : spare - room);
  }

  /**
   * While a request waits at the end, its buttons stay where they are, and what
   * comes below it takes the free line first.
   */
  private holdWaitingCard(): void {
    if (this.tail || !this.isFollowing) return;
    let row = this.rows.lastElementChild;
    while (row && !row.matches("[data-row]")) row = row.previousElementSibling;
    const card = [...(row?.querySelectorAll(DECIDE_BUTTONS) ?? [])]
      .at(-1)
      ?.closest("article");
    if (!card) return;
    this.tail = { card, height: this.getTail(card), hidden: this.tight };
  }

  private getFollowTop(): number {
    const end = this.getEndTop();
    const held =
      this.heldRowId &&
      this.content.querySelector(`[data-row="${CSS.escape(this.heldRowId)}"]`);
    if (!held) return end;
    const first =
      this.scroller.scrollTop + this.getTop(held) - this.covered - TOP_GAP;
    return Math.min(end, Math.max(0, first, this.getButtonsTop(held)));
  }

  /**
   * How far a reply has to go up so that the buttons of its request are above the
   * field. A request higher than the screen loses its top to that, never them.
   */
  private getButtonsTop(row: Element): number {
    const buttons = row.querySelector(DECIDE_BUTTONS);
    if (!buttons) return 0;
    const at = (element: Element) =>
      this.scroller.scrollTop + this.getTop(element);
    const { height } = buttons.getBoundingClientRect();
    const top = at(buttons) + height + TOP_GAP - this.covered - this.getRoom();
    const cat = row.querySelector(CAT);
    if (!cat) return top;
    // Half behind the header is worse than gone
    const above = at(cat) - this.covered;
    const gone = above + OUT_OF_SIGHT * cat.getBoundingClientRect().height;
    return above < top && top < gone ? gone : top;
  }

  private moveTo(top: number): void {
    if (Math.abs(this.scroller.scrollTop - top) >= 0.5) {
      this.scroller.scrollTop = top;
    }
    this.lastTop = this.scroller.scrollTop;
  }

  /** Notes what is being read: the first block in sight and the row it is in. */
  private remember(): void {
    this.holdWaitingCard();
    this.lastTop = this.scroller.scrollTop;
    this.lastRoom = this.scroller.clientHeight;
    this.lastWidth = this.scroller.clientWidth;
    this.lastHeight = this.content.offsetHeight;
    const distance = this.getEnd() - this.lastTop;
    this.wasAtEnd = distance <= FOLLOW_REACH;
    this.onChange({
      isAtEnd: distance <= END_REACH,
      isNearTop: this.isNearTop(),
    });
    // The browser keeps this list up to date, so scrolling searches nothing.
    const row = this.findFirstInSight(this.rows.children);
    const block =
      row && this.findFirstInSight(row.querySelectorAll("[data-block]"));
    this.anchors = [block, row].flatMap((element) =>
      element
        ? [
            {
              element,
              top: this.getTop(element),
              toEnd: this.getToEnd(element),
            },
          ]
        : [],
    );
  }

  private findFirstInSight(elements: ArrayLike<Element>): Element | undefined {
    let low = 0;
    let high = elements.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      const element = elements[middle];
      const isAbove =
        element &&
        this.getTop(element) + element.getBoundingClientRect().height <=
          this.covered;
      if (isAbove) low = middle + 1;
      else high = middle;
    }
    return elements[low];
  }
}
