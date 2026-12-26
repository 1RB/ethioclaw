"use client";

import { Component, createRef } from "react";

const SLIDE_MS = 350;
const FADE_MS = 120;
/** As long as the window of wide screens takes to fade. */
const WINDOW_MS = 200;

interface LeavingScreenProps {
  isLeaving: boolean;
  children: React.ReactNode;
}

interface Snapshot {
  picture: HTMLElement;
  offsets: number[];
  isPhone: boolean;
}

/**
 * The router removes a page as soon as the address changes. This keeps a picture
 * of it, taken just before, and slides that out over the screen below. In the
 * window of wide screens it stays until that has faded.
 */
export class LeavingScreen extends Component<LeavingScreenProps> {
  private readonly ref = createRef<HTMLDivElement>();

  getSnapshotBeforeUpdate(previous: LeavingScreenProps) {
    const screen = this.ref.current;
    const isPhone = window.matchMedia("(width < 64rem)").matches;
    if (!screen || previous.isLeaving || !this.props.isLeaving) return null;

    const picture = screen.cloneNode(true) as HTMLElement;
    const scrollers = screen.querySelectorAll("[data-page-scroller]");
    const offsets = [...scrollers].map((scroller) => scroller.scrollTop);
    return { picture, offsets, isPhone };
  }

  componentDidUpdate(
    _props: LeavingScreenProps,
    _state: object,
    snapshot: Snapshot | null,
  ) {
    if (!snapshot) return;
    const { picture, offsets, isPhone } = snapshot;
    picture.inert = true;
    picture.className =
      "bg-background max-lg:shadow-overlay pointer-events-none absolute inset-0 z-20";
    this.ref.current?.parentElement?.append(picture);
    picture
      .querySelectorAll("[data-page-scroller]")
      .forEach((scroller, i) => (scroller.scrollTop = offsets[i] ?? 0));

    const isStill = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const easing = getComputedStyle(picture).getPropertyValue("--spring-ui");
    const slide = { transform: ["none", "translateX(100%)"] };
    const animation = !isPhone
      ? picture.animate({ opacity: [1, 1] }, WINDOW_MS)
      : isStill
        ? picture.animate({ opacity: [1, 0] }, FADE_MS)
        : picture.animate(slide, {
            duration: SLIDE_MS,
            easing: getSupportedEasing(easing),
          });
    const remove = () => picture.remove();
    animation.finished.then(remove, remove);
  }

  render() {
    return (
      <div
        ref={this.ref}
        className={this.props.isLeaving ? "h-full max-lg:invisible" : "h-full"}
      >
        {this.props.children}
      </div>
    );
  }
}

function getSupportedEasing(easing: string): string {
  return CSS.supports("animation-timing-function", easing)
    ? easing
    : "cubic-bezier(0.23, 1, 0.32, 1)";
}
