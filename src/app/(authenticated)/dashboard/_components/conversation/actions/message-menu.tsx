"use client";

import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { flushSync } from "react-dom";
import { Dialog } from "radix-ui";
import { cn } from "~/lib/utils";
import type { ComposerUi, ThreadItem } from "../contract";
import { getSpring, GLIDE, hasReducedMotion } from "../thread/glide";
import { findBubble, getRestingRect } from "./bubble-element";
import { canReactTo } from "./can-respond";
import { formatExactTime } from "./format-exact-time";
import { getMenuActions, type MenuAction } from "./get-menu-actions";
import { hideBubble, leaveBehind } from "./leave-behind";
import { MenuItem } from "./menu-item";
import { getOpenedFrom } from "./menu-origin";
import { placeMenu } from "./place-menu";
import { ReactionBar } from "./reaction-bar";
import { useCloseWatcher } from "./use-close-watcher";
import { useMenuAction } from "./use-menu-action";

const MARGIN = 8;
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
 * On touch the bubble is lifted out of a dimmed thread, with the reactions above
 * and the actions below. With a mouse or keyboard they open at the pointer or
 * control instead, and nothing is dimmed.
 */
export function MessageMenu({ menu, message, onClose }: MessageMenuProps) {
  const { target, input } = menu;
  const isTouch = input === "touch";
  const overlayRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const run = useMenuAction();
  // Letting go after a short hold can still count as a tap, on what is there now.
  const isFingerDownRef = useRef(isTouch);

  const actions = getMenuActions(message, target, input, new Date());
  const canReact = canReactTo(message);
  const { messageId, bubbleKey, approvalId } = target;

  const place = useCallback(
    (isOpening = false) => {
      const [overlay, content, list] = [
        overlayRef.current,
        contentRef.current,
        listRef.current,
      ];
      if (!overlay || !content || !list) return;
      const bar = barRef.current;
      const lifted = bubbleRef.current;
      const live = findBubble({ messageId, bubbleKey, approvalId });
      const area = getArea(overlay);
      const { origin } = getOpenedFrom();
      const anchor =
        origin instanceof HTMLElement
          ? origin.getBoundingClientRect()
          : origin
            ? new DOMRect(origin.x, origin.y, 0, 0)
            : live
              ? getRestingRect(live)
              : new DOMRect(
                  area.left,
                  area.top + area.height / 2,
                  area.width,
                  0,
                );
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
        copy.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
        Object.assign(copy.style, {
          transform: "",
          opacity: "",
          margin: "0",
          width: "100%",
          maxWidth: "none",
        });
        lifted.append(copy);
      }
      const isCut = spot.bubble.height < anchor.height - 1;
      lifted.style.left = `${anchor.left}px`;
      lifted.style.top = `${spot.bubble.top}px`;
      lifted.style.width = `${anchor.width}px`;
      // Uncut, the reaction on its edge stays in view.
      lifted.style.height = isCut ? `${spot.bubble.height}px` : "";
      lifted.toggleAttribute("data-cut", isCut);
      if (!isOpening || hasReducedMotion()) return;
      const travel = anchor.top - spot.bubble.top;
      const start = Math.max(-MAX_TRAVEL, Math.min(travel, MAX_TRAVEL));
      const spring = { duration: GLIDE.duration, easing: getSpring() };
      // From where it is pressed down in the thread, all of it in one piece
      lifted.animate({ scale: ["0.98", "1.02"] }, spring);
      for (const part of [lifted, bar, list]) {
        part?.animate({ translate: [`0 ${start}px`, "0 0"] }, spring);
      }
    },
    [messageId, bubbleKey, approvalId],
  );

  /**
   * Everything is measured and set before the first paint. An effect of this
   * component would be too early: the portal is only filled after it.
   */
  const attach = useCallback(
    (content: HTMLDivElement | null) => {
      contentRef.current = content;
      if (!content) return;
      place(true);
      content.getBoundingClientRect();
      // Not `data-open`: that is also how Radix says it, from the first frame on
      overlayRef.current?.setAttribute("data-placed", "");
      content.setAttribute("data-placed", "");
    },
    [place],
  );

  // The keyboard closes under the menu, the window turns, or the bubble grows.
  useEffect(() => {
    const live = findBubble({ messageId, bubbleKey, approvalId });
    const update = () => place();
    const observer = new ResizeObserver(update);
    if (live) observer.observe(live);
    if (listRef.current) observer.observe(listRef.current);
    const view = window.visualViewport;
    view?.addEventListener("resize", update);
    view?.addEventListener("scroll", update);
    window.addEventListener("resize", update);
    // The thread may scroll itself once the keyboard is gone.
    document.addEventListener("scroll", update, true);
    return () => {
      observer.disconnect();
      view?.removeEventListener("resize", update);
      view?.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      document.removeEventListener("scroll", update, true);
    };
  }, [place, messageId, bubbleKey, approvalId]);

  // The lifted copy stands in for the bubble, which mustn't show through it.
  useLayoutEffect(() => {
    const live = isTouch && findBubble({ messageId, bubbleKey, approvalId });
    if (!live) return;
    return hideBubble(live);
  }, [isTouch, messageId, bubbleKey, approvalId]);

  /**
   * Takes the menu away inside the event itself, focus trap included, so that
   * whatever comes next can move the focus and bring up a phone's keyboard.
   */
  const dismiss = ({
    keepsFocus,
    isReply = false,
  }: {
    keepsFocus: boolean;
    /** The reply dims the thread from now on, and has a copy of its own. */
    isReply?: boolean;
  }) => {
    const { focused } = getOpenedFrom();
    const parts = [isReply ? null : overlayRef.current, contentRef.current];
    leaveBehind(
      parts.filter((part) => part !== null),
      isTouch && !isReply
        ? findBubble({ messageId, bubbleKey, approvalId })
        : null,
      { isReply },
    );
    flushSync(onClose);
    if (keepsFocus && focused?.isConnected) {
      focused.focus({ preventScroll: true });
    }
  };

  useCloseWatcher(true, () => dismiss({ keepsFocus: true }));

  const select = (action: MenuAction) => {
    const isReply = action === "reply";
    const lifted = isReply
      ? bubbleRef.current?.getBoundingClientRect()
      : undefined;
    dismiss({ keepsFocus: !isReply && action !== "edit", isReply });
    run(action, message, target, lifted);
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
    "bg-popover text-popover-foreground border-border shadow-overlay pointer-events-auto fixed border transition-[opacity,scale] duration-280 ease-spring-ui opacity-0 scale-92 group-data-placed/menu:opacity-100 group-data-placed/menu:scale-100";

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
            "pt-safe pb-safe fixed inset-0 z-50 opacity-0 transition-opacity duration-150 ease-out data-placed:opacity-100",
            isTouch && "bg-focus",
          )}
        />
        <Dialog.Content
          ref={attach}
          data-side={isMine ? "right" : "left"}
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
          onPointerDownCapture={() => (isFingerDownRef.current = false)}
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
              inert
              className="pointer-events-none fixed z-10 scale-102 **:animate-none! data-cut:overflow-hidden data-cut:mask-b-from-[calc(100%-32px)]"
            />
          )}
          {canReact && (
            <div
              ref={barRef}
              data-part
              className={cn(
                surface,
                "rounded-full",
                isMine ? "origin-bottom-right" : "origin-bottom-left",
              )}
            >
              <ReactionBar
                message={message}
                target={target}
                onPick={() => dismiss({ keepsFocus: true })}
              />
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
            <p className="text-muted-foreground text-label border-border shrink-0 border-b px-4 py-2 pointer-fine:mb-1">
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
