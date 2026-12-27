"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { Dialog } from "radix-ui";
import { keepOpenForToasts } from "~/components/core/toast-layer";
import { useMediaQuery } from "~/components/core/use-media-query";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";
import { useCloseWatcher } from "../conversation/actions/use-close-watcher";
import { focusRegion } from "../shell/focus-region";
import { followKeyboard } from "../shell/follow-keyboard";
import { AddressLine } from "./address-line";
import { BrowserPicture } from "./browser-picture";
import { DoingTrail } from "./doing-trail";
import { PAGE_SIZE } from "./page-size";
import { PagePicker } from "./page-picker";
import { PageSurface } from "./page-surface";
import type { TypeBarHandle } from "./type-bar";
import { useBrowserControl } from "./use-browser-control";
import { usePageSteps } from "./use-page-steps";
import { useReplyBrowser } from "./use-reply-browser";
import { ViewControls } from "./view-controls";

interface BrowserViewProps {
  messageId: string;
  /** They asked for it already, so it is theirs as soon as there is a page. */
  takesOver: boolean;
  onClose: () => void;
}

/**
 * The assistant's browser over the thread: to watch it work, or to take over and
 * do something there oneself.
 */
export function BrowserView({
  messageId,
  takesOver,
  onClose,
}: BrowserViewProps) {
  const isWide = useMediaQuery("(min-width: 64rem)");
  const isTouch = useMediaQuery("(pointer: coarse)");
  const browser = useReplyBrowser({
    messageId,
    isLooking: true,
    isOpened: true,
  });
  const { live, isLive, hasControl, asked, still, isWorking, url } = browser;
  const { status, state, trail } = live;
  const { take, giveBack, changing, fail } = useBrowserControl(messageId);
  const steps = usePageSteps(messageId, fail);
  const [hasActed, setHasActed] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const typeBarRef = useRef<TypeBarHandle>(null);
  const handBackRef = useRef<HTMLButtonElement>(null);
  useCloseWatcher(true, onClose);

  const takeRef = useRef(takesOver ? take : null);
  useEffect(() => {
    void takeRef.current?.();
    takeRef.current = null;
  }, []);

  // The portal only has it a frame later
  const [box, setBox] = useState<HTMLElement | null>(null);
  useEffect(() => {
    if (box) return followKeyboard(box, () => undefined);
  }, [box]);

  const size = live.size ?? still ?? PAGE_SIZE;
  const title = state?.title ?? still?.title ?? "";
  const isFilling = hasControl && !isWide;
  const isOver = !isLive && !isWorking;
  const page = isLive
    ? state?.session
      ? "open"
      : "opening"
    : browser.isChecking || isWorking
      ? "unknown"
      : "gone";
  const doing =
    isLive && status === "lost"
      ? "Connection lost. Trying again…"
      : isOver
        ? (still?.title ?? "")
        : live.size
          ? (state?.doing ?? "Working on this page")
          : "Opening the browser…";

  const handBack = async (note?: string) => {
    await steps.finish();
    if (await giveBack(note)) onClose();
  };

  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="bg-scrim animate-in fade-in-0 fixed inset-0 z-50 duration-200" />
        <Dialog.Content
          ref={(element) => {
            boxRef.current = element;
            setBox(element);
          }}
          aria-describedby={undefined}
          onEscapeKeyDown={(event) => {
            // In there Escape only leaves the page or the address
            const { target } = event;
            if (
              target instanceof Element &&
              target.closest("[data-own-escape]")
            ) {
              event.preventDefault();
            }
          }}
          onInteractOutside={(event) => {
            keepOpenForToasts(event);
            // A press beside it must not end what they are in the middle of
            if (hasControl) event.preventDefault();
          }}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            boxRef.current?.focus({ preventScroll: true });
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (document.activeElement !== document.body) return;
            focusRegion(document.querySelector("main"));
          }}
          className={cn(
            "sky-page animate-in fade-in-0 fixed inset-x-0 top-0 z-50 flex h-dvh flex-col duration-200 outline-none",
            "max-lg:pt-safe max-lg:slide-in-from-bottom-6",
            "lg:shadow-overlay lg:rounded-field lg:zoom-in-97 lg:inset-0 lg:m-auto lg:h-fit lg:w-[min(94vw,calc((100dvh-11.5rem)*1.4222))]",
          )}
        >
          <Dialog.Title className="sr-only">
            {hasControl ? "You have the browser" : "The assistant's browser"}
          </Dialog.Title>
          <div
            className={cn(
              "flex h-14 shrink-0 items-center gap-1 px-1.5 lg:px-2",
              // So that the name of the site is in the middle
              !hasControl && "pl-[3.375rem]",
            )}
          >
            <AddressLine url={url} hasControl={hasControl} steps={steps} />
            <Dialog.Close asChild>
              <Button
                variant="ghost"
                size="icon-touch"
                aria-label="Close"
                className="rounded-full"
              >
                <X />
              </Button>
            </Dialog.Close>
          </div>

          <div
            className={cn(
              "relative flex min-h-0 flex-1 flex-col px-2 lg:flex-none lg:px-3",
              !hasControl && "justify-center",
            )}
          >
            <PageSurface
              size={size}
              path={url?.split(/[?#]/)[0] ?? ""}
              label={title === "" ? "The page" : title}
              hasControl={hasControl}
              isFilling={isFilling}
              steps={steps}
              onPress={() => {
                setHasActed(true);
                typeBarRef.current?.startOver();
              }}
              onLeave={() => handBackRef.current?.focus()}
              className={cn(
                "raised w-full rounded-[16px]",
                isFilling && "min-h-0 flex-1",
              )}
            >
              <BrowserPicture messageId={messageId} browser={browser} />
            </PageSurface>
            {hasControl && state?.picker && (
              <PagePicker
                key={JSON.stringify(state.picker)}
                picker={state.picker}
                onPick={(value) => steps.add({ type: "pick", value })}
              />
            )}
            {!hasControl && (
              <div className="px-3 pt-6 lg:hidden">
                <DoingTrail
                  trail={isOver || asked ? [] : trail}
                  text={asked ?? doing}
                />
              </div>
            )}
          </div>

          <div className="shrink-0 px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:flex lg:min-h-18 lg:items-center lg:gap-4 lg:px-5 lg:py-3">
            <ViewControls
              page={page}
              hasControl={hasControl}
              isTouch={isTouch}
              hasActed={hasActed}
              isLost={isLive && status === "lost"}
              asked={asked}
              doing={doing}
              changing={changing}
              steps={steps}
              typeBarRef={typeBarRef}
              handBackRef={handBackRef}
              onTakeOver={() => void take()}
              onHandBack={(note) => void handBack(note)}
            />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
