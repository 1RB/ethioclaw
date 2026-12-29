"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { Dialog } from "radix-ui";
import { cn } from "~/lib/utils";
import type { ComposerUi, ThreadItem } from "../contract";
import { startReply } from "../composer/composer-focus";
import { useDailyLimit } from "../store/use-daily-limit";
import { findBubble, getRestingRect } from "./bubble-element";
import { canReactTo } from "./can-respond";
import { formatExactTime } from "./format-exact-time";
import { getMenuActions, type MenuAction } from "./get-menu-actions";
import { leaveBehind } from "./leave-behind";
import { MenuItem } from "./menu-item";
import { getOpenedFrom } from "./menu-origin";
import { placeMenu } from "./place-menu";
import { ReactionBar } from "./reaction-bar";
import { useCloseWatcher } from "./use-close-watcher";
import { useMenuAction } from "./use-menu-action";

const MARGIN = 8;
const MAX_TAP_MS = 350;
const GAP = 8;
/** A jump from further away than this is not worth following. */
const MAX_TRAVEL = 240;

function getArea(safeArea: HTMLElement) {
  const { paddingTop, paddingBottom } = getComputedStyle(safeArea);
  const view = window.visualViewport;
  const top = (view?.offsetTop ?? 0) + Math.max(MARGIN, parseFloat(paddingTop));
  const height = view?.height ?? window.innerHeight;
  const bottom =
    (view?.offsetTop ?? 0) +
    height -
    Math.max(MARGIN, parseFloat(paddingBottom));
  return {
    left: MARGIN,
    top,
    width: document.documentElement.clientWidth - 2 * MARGIN,
    height: bottom - top,
  };
}

interface MessageMenuProps {
  menu: NonNullable<ComposerUi["menu"]>;
  message: ThreadItem;
  onClose: () => void;
}

/**
 * On touch the bubble is lifted out of a thread that goes out of focus, with the reactions above
 * and the actions below. With a mouse all of it is one panel at the pointer or
 * control instead, and nothing is dimmed.
 */
export function MessageMenu({ menu, message, onClose }: MessageMenuProps) {
  const { target, input } = menu;
  const isTouch = input === "touch";
  const overlayRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const run = useMenuAction();
  // Letting go after a short hold can still count as a tap, on what is there now.
  const isFingerDownRef = useRef(isTouch);

  const isClosed = useDailyLimit() !== null;
  const actions = getMenuActions(message, target, input, new Date(), isClosed);
  const canReact = canReactTo(message);
  const { messageId, bubbleKey, approvalId, fileId } = target;

  const place = useCallback(() => {
    const [overlay, content, list] = [
      overlayRef.current,
      contentRef.current,
      listRef.current,
    ];
    if (!overlay || !content || !list) return;
    // With a mouse the reactions are inside of the list
    const bar = isTouch ? barRef.current : null;
    const lifted = bubbleRef.current;
    const live = findBubble({ messageId, bubbleKey, approvalId, fileId });
    const area = getArea(overlay);
    const { origin } = getOpenedFrom();
    const anchor =
      origin instanceof HTMLElement
        ? origin.getBoundingClientRect()
        : origin
          ? new DOMRect(origin.x, origin.y, 0, 0)
          : live
            ? getRestingRect(live)
            : new DOMRect(area.left, area.top + area.height / 2, area.width, 0);
    const isRight = content.dataset.side === "right";

    const spot = placeMenu({
      area,
      anchor,
      side:
        origin && !(origin instanceof HTMLElement)
          ? "left"
          : isRight
            ? "right"
            : "left",
      bar: bar && { width: bar.offsetWidth, height: bar.offsetHeight },
      menu: { width: list.offsetWidth, height: list.scrollHeight + 2 },
      gap: GAP,
    });

    if (bar && spot.bar) {
      bar.style.left = `${spot.bar.left}px`;
      bar.style.top = `${spot.bar.top}px`;
    }
    list.style.left = `${spot.menu.left}px`;
    list.style.top = `${spot.menu.top}px`;
    list.style.maxHeight = `${spot.menu.maxHeight}px`;

    if (!lifted) return;
    if (!live) {
      lifted.replaceChildren();
      return;
    }
    if (!lifted.firstChild) {
      const copy = live.cloneNode(true) as HTMLElement;
      copy.removeAttribute("data-bubble");
      copy.removeAttribute("data-pressed");
      copy.classList.remove("bubble-touch");
      copy.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
      // Its text can be selected, but nothing in it does anything
      copy
        .querySelectorAll("a, button, [tabindex]")
        .forEach((el) => el.setAttribute("tabindex", "-1"));
      copy
        .querySelectorAll("input, textarea, select, button")
        .forEach((el) => el.setAttribute("inert", ""));
      Object.assign(copy.style, {
        transform: "",
        visibility: "",
        margin: "0",
        width: "100%",
        maxWidth: "none",
      });
      // It is out of the thread, which has colors of its own on wide screens
      const colors = getComputedStyle(live);
      for (const name of ["--bubble-them", "--background", "--card"]) {
        for (const part of [lifted, overlay]) {
          part.style.setProperty(name, colors.getPropertyValue(name));
        }
      }
      lifted.append(copy);
    }
    const isCut = spot.bubble.height < anchor.height - 1;
    lifted.style.left = `${anchor.left}px`;
    lifted.style.top = `${spot.bubble.top}px`;
    lifted.style.width = `${anchor.width}px`;
    // Uncut, the reaction on its edge stays in view.
    lifted.style.height = isCut ? `${spot.bubble.height}px` : "";
    lifted.toggleAttribute("data-cut", isCut);
    const travel = anchor.top - spot.bubble.top;
    lifted.style.setProperty(
      "--travel",
      `${Math.max(-MAX_TRAVEL, Math.min(travel, MAX_TRAVEL))}px`,
    );
  }, [isTouch, messageId, bubbleKey, approvalId, fileId]);

  // Everything is measured and set before the first paint.
  useLayoutEffect(() => {
    place();
    const [overlay, content] = [overlayRef.current, contentRef.current];
    content?.getBoundingClientRect();
    overlay?.setAttribute("data-open", "");
    content?.setAttribute("data-open", "");
  }, [place]);

  // The keyboard closes under the menu, the window turns, or the bubble grows.
  useEffect(() => {
    const live = findBubble({ messageId, bubbleKey, approvalId, fileId });
    const observer = new ResizeObserver(place);
    if (live) observer.observe(live);
    if (listRef.current) observer.observe(listRef.current);
    const view = window.visualViewport;
    view?.addEventListener("resize", place);
    view?.addEventListener("scroll", place);
    window.addEventListener("resize", place);
    // The thread may scroll itself once the keyboard is gone.
    document.addEventListener("scroll", place, true);
    return () => {
      observer.disconnect();
      view?.removeEventListener("resize", place);
      view?.removeEventListener("scroll", place);
      window.removeEventListener("resize", place);
      document.removeEventListener("scroll", place, true);
    };
  }, [place, messageId, bubbleKey, approvalId, fileId]);

  // The lifted copy stands in for the bubble, which mustn't show through it.
  useEffect(() => {
    if (!isTouch) return;
    const live = findBubble({ messageId, bubbleKey, approvalId, fileId });
    live?.style.setProperty("visibility", "hidden");
    return () => {
      live?.style.removeProperty("visibility");
    };
  }, [isTouch, messageId, bubbleKey, approvalId, fileId]);

  /**
   * Takes the menu away inside the event itself, focus trap included, so that
   * whatever comes next can move the focus and bring up a phone's keyboard.
   */
  const dismiss = ({ keepsFocus }: { keepsFocus: boolean }) => {
    const { focused } = getOpenedFrom();
    const content = contentRef.current;
    if (content) leaveBehind([content], isTouch ? overlayRef.current : null);
    flushSync(onClose);
    if (keepsFocus && focused?.isConnected) {
      focused.focus({ preventScroll: true });
    }
  };

  useCloseWatcher(true, () => dismiss({ keepsFocus: true }));

  // Holding the lifted message selects its words, and the rest makes room for it
  const [isSelecting, setIsSelecting] = useState(false);
  /** What the finger that is down now began with. */
  const touchRef = useRef({ startedAt: 0, wasSelecting: false });
  useEffect(() => {
    if (!isTouch) return;
    const handleChange = () => {
      const selection = document.getSelection();
      setIsSelecting(
        !!selection &&
          !selection.isCollapsed &&
          !!bubbleRef.current?.contains(selection.anchorNode),
      );
    };
    // The dialog cancels every move that scrolls nothing, and with it the drag
    // that makes a selection longer
    const lifted = bubbleRef.current;
    const keepDrag = (event: TouchEvent) => {
      const selection = document.getSelection();
      if (
        selection &&
        !selection.isCollapsed &&
        lifted?.contains(selection.anchorNode)
      ) {
        event.stopPropagation();
      }
    };
    lifted?.addEventListener("touchmove", keepDrag);
    document.addEventListener("selectionchange", handleChange);
    return () => {
      lifted?.removeEventListener("touchmove", keepDrag);
      document.removeEventListener("selectionchange", handleChange);
      document.getSelection()?.removeAllRanges();
    };
  }, [isTouch]);

  const select = (action: MenuAction) => {
    const lifted = bubbleRef.current;
    if (action === "reply" && lifted) {
      // It goes on to the field from here, instead of back to its place
      const origin = lifted.getBoundingClientRect();
      lifted.replaceChildren();
      dismiss({ keepsFocus: false });
      startReply(target, origin);
      return;
    }
    dismiss({ keepsFocus: action !== "reply" && action !== "edit" });
    run(action, message, target);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const { key } = event;
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(key)) return;
    // Left and right move between the emoji, up and down between everything else.
    const emoji = barRef.current?.querySelector<HTMLElement>(
      '[role="radio"][tabindex="0"], [role="radio"]',
    );
    const stops = [
      ...(emoji ? [emoji] : []),
      ...(listRef.current?.querySelectorAll<HTMLElement>("[data-menu-item]") ??
        []),
    ];
    const { activeElement } = document;
    const current = barRef.current?.contains(activeElement)
      ? 0
      : stops.findIndex((stop) => stop === activeElement);
    const next =
      key === "Home"
        ? 0
        : key === "End"
          ? stops.length - 1
          : key === "ArrowDown"
            ? (current + 1) % stops.length
            : (Math.max(current, 0) - 1 + stops.length) % stops.length;
    event.preventDefault();
    stops[next]?.focus();
  };

  const isMine = message.role === "user";
  const surface =
    "bg-popover text-popover-foreground border-border shadow-overlay pointer-events-auto fixed border transition-[opacity,scale] duration-[410ms] ease-spring-ui opacity-0 scale-92 group-data-open/menu:opacity-100 group-data-open/menu:scale-100 group-data-selecting/menu:pointer-events-none group-data-selecting/menu:opacity-0";

  const reactions = (
    <ReactionBar
      message={message}
      target={target}
      onPick={() => dismiss({ keepsFocus: true })}
    />
  );

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => !open && dismiss({ keepsFocus: true })}
    >
      <Dialog.Portal>
        <Dialog.Overlay
          ref={overlayRef}
          onContextMenu={(event) => {
            event.preventDefault();
            dismiss({ keepsFocus: true });
          }}
          className={cn(
            "pt-safe pb-safe fixed inset-0 z-50 opacity-0 transition-opacity duration-200 ease-out data-open:opacity-100",
            isTouch && "focus-veil",
          )}
        />
        <Dialog.Content
          ref={contentRef}
          data-side={isMine ? "right" : "left"}
          data-selecting={isSelecting || undefined}
          aria-describedby={undefined}
          onKeyDown={handleKeyDown}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            if (input !== "keyboard") {
              contentRef.current?.focus({ preventScroll: true });
              return;
            }
            contentRef.current
              ?.querySelector<HTMLElement>('[role="radio"], [data-menu-item]')
              ?.focus();
          }}
          onCloseAutoFocus={(event) => event.preventDefault()}
          onPointerDownCapture={(event) => {
            isFingerDownRef.current = false;
            touchRef.current = {
              startedAt: event.timeStamp,
              wasSelecting: isSelecting,
            };
            // Not before: the finger that opened the menu would select as well
            bubbleRef.current?.setAttribute("data-selectable", "");
          }}
          onMouseDownCapture={(event) => {
            if (isFingerDownRef.current) event.preventDefault();
          }}
          onClickCapture={(event) => {
            // Without a pointer it comes from a keyboard or screen reader.
            if (!isFingerDownRef.current || event.detail === 0) return;
            event.preventDefault();
            event.stopPropagation();
          }}
          className="group/menu fixed top-0 left-0 z-50 size-0 outline-none"
        >
          <Dialog.Title className="sr-only">
            {isMine ? "Your message" : "Assistant's message"}
          </Dialog.Title>
          {isTouch && (
            <div
              ref={bubbleRef}
              data-part="lifted"
              aria-hidden
              onClick={(event) => {
                event.preventDefault();
                // A hold is for selecting, and a tap after that only ends it
                const { startedAt, wasSelecting } = touchRef.current;
                const isHold = event.timeStamp - startedAt > MAX_TAP_MS;
                if (!isHold && !wasSelecting) dismiss({ keepsFocus: true });
              }}
              className="ease-spring-ui data-selectable:selectable fixed translate-y-(--travel) scale-98 transition-[translate,scale] duration-[410ms] **:animate-none! group-data-open/menu:translate-y-0 group-data-open/menu:scale-100 data-cut:overflow-y-auto data-cut:overscroll-contain data-cut:mask-b-from-[calc(100%-32px)] data-cut:pb-8"
            />
          )}
          {canReact && isTouch && (
            <div
              ref={barRef}
              data-part
              className={cn(
                surface,
                "rounded-full",
                isMine ? "origin-bottom-right" : "origin-bottom-left",
              )}
            >
              {reactions}
            </div>
          )}
          <div
            ref={listRef}
            data-part
            className={cn(
              surface,
              "rounded-panel pointer-fine:rounded-control flex min-w-56 flex-col overflow-y-auto overscroll-contain pointer-fine:pb-1",
              isMine ? "origin-top-right" : "origin-top-left",
            )}
          >
            {canReact && !isTouch && (
              <div ref={barRef} className="shrink-0">
                {reactions}
              </div>
            )}
            <p
              className={cn(
                "text-muted-foreground text-label border-border shrink-0 border-b px-4 py-2 pointer-fine:mb-1",
                canReact && !isTouch && "pt-1",
              )}
            >
              {formatExactTime(message.createdAt)}
            </p>
            {actions.map((action) => (
              <MenuItem
                key={action}
                action={action}
                retry={message.retry}
                onSelect={() => select(action)}
              />
            ))}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
