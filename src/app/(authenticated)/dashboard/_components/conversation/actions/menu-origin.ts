import type { BubbleTarget, ComposerUi } from "../contract";
import { useComposerUi } from "../store/use-composer-ui";
import { finishHoldHint } from "./use-hold-hint";

/** Where a mouse pressed, or the control that opened the menu. */
export type MenuOrigin = { x: number; y: number } | HTMLElement;

interface OpenedFrom {
  /** Null on touch, where the menu goes around the bubble itself. */
  origin: MenuOrigin | null;
  /** Gets the focus back, so typing goes on after a look at the menu. */
  focused: HTMLElement | null;
}

let openedFrom: OpenedFrom = { origin: null, focused: null };

export function getOpenedFrom(): OpenedFrom {
  return openedFrom;
}

export function openMenu(
  target: BubbleTarget,
  input: NonNullable<ComposerUi["menu"]>["input"],
  origin: MenuOrigin | null = null,
): void {
  const { activeElement } = document;
  openedFrom = {
    origin,
    focused:
      activeElement instanceof HTMLElement && activeElement !== document.body
        ? activeElement
        : null,
  };
  if (input === "touch") finishHoldHint();
  useComposerUi.setState({ menu: { target, input } });
}
