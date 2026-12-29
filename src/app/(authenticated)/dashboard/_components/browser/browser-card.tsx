"use client";

import { useRef } from "react";
import { ChevronRight, Globe, Maximize2 } from "lucide-react";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";
import { isThreadVeiled } from "../conversation/store/is-thread-veiled";
import { useComposerUi } from "../conversation/store/use-composer-ui";
import { BrowserPicture } from "./browser-picture";
import { DoneList, type DoneStep } from "./done-list";
import { getSiteName } from "./get-site-name";
import { PAGE_SIZE } from "./page-size";
import { openBrowserView, useBrowserView } from "./use-browser-view";
import { useBrowserControl } from "./use-browser-control";
import { useInSight } from "./use-in-sight";
import { useReplyBrowser } from "./use-reply-browser";

interface BrowserCardProps {
  messageId: string;
  /** What the reply changed there, once it is known. */
  done: DoneStep[];
}

/**
 * All that a reply does in the browser, in one place of the thread: the page as it
 * is while the assistant works on it, and how it looked in the end.
 */
export function BrowserCard({ messageId, done }: BrowserCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const isInSight = useInSight(cardRef);
  const isOpenLarge = useBrowserView((view) => view.messageId === messageId);
  const isVeiled = useComposerUi(isThreadVeiled);
  const browser = useReplyBrowser({
    messageId,
    isLooking: isInSight && !isOpenLarge,
    isOpened: false,
  });
  const { giveBack, changing } = useBrowserControl(messageId);
  const { work, live, isLive, isWorking, hasControl, asked, still } = browser;
  const { status, state, size } = live;
  if (!work) return null;

  const site = getSiteName(browser.url);
  const isStarting = isWorking && !size && status !== "closed";
  const hasPicture = isStarting || isLive || still !== null || size !== null;
  const count = work.callIds.length;
  // Nobody knows yet whether a crew member uses it, or whether it may open
  const isHidden = work.isCertain
    ? !work.hasBegun && !isLive
    : !isLive && !still;

  const request = asked ?? (browser.isMissed ? work.handOver?.reason : null);
  const line =
    status === "lost" && isLive
      ? "Connection lost. Trying again…"
      : hasControl
        ? "You have the browser"
        : isStarting
          ? "Opening the browser…"
          : isLive || isWorking
            ? (state?.doing ?? "Working on this page")
            : (still?.title ?? null);

  return (
    <div ref={cardRef} className={cn(isHidden && "h-px")}>
      {!isHidden && (
        <article
          aria-label={site ? `Browser, ${site}` : "Browser"}
          className="border-border bg-card rounded-panel relative w-full max-w-[26rem] border p-1.5 transition-opacity duration-200 starting:opacity-0"
        >
          <div className="flex h-9 items-center gap-2 pr-1.5 pl-2.5">
            <Globe
              aria-hidden
              className="text-muted-foreground size-4 shrink-0"
            />
            <p className="text-detail min-w-0 flex-1 truncate font-medium">
              {site ?? "Browser"}
            </p>
            {isLive && status === "live" && (
              <p className="text-muted-foreground text-label flex items-center gap-1.5">
                <span aria-hidden className="bg-signal size-1.5 rounded-full" />
                Live
              </p>
            )}
            {hasPicture && (
              <Maximize2
                aria-hidden
                className="text-muted-foreground size-3.5 shrink-0"
              />
            )}
          </div>
          {hasPicture && (
            <div
              style={{ aspectRatio: PAGE_SIZE.width / PAGE_SIZE.height }}
              className="sky-page relative overflow-hidden rounded-[14px]"
            >
              <BrowserPicture
                messageId={messageId}
                browser={browser}
                isPaused={isVeiled || isOpenLarge}
              />
              <button
                type="button"
                aria-label={
                  isLive ? "Watch the browser large" : "Show the page large"
                }
                onClick={() => openBrowserView(messageId)}
                className="focus-visible:ring-ring ring-border absolute inset-0 rounded-[14px] ring-1 outline-none ring-inset focus-visible:ring-2"
              />
            </div>
          )}
          <div className="px-2.5 pt-2 pb-1.5">
            {request && !hasControl ? (
              <p className="text-bubble pb-2.5 text-pretty break-words">
                {request}
              </p>
            ) : (
              line && (
                <p
                  key={line}
                  className={cn(
                    "text-row min-h-5 truncate pb-1 transition-opacity duration-200 starting:opacity-0",
                    !isLive && !isWorking && "text-muted-foreground",
                  )}
                >
                  {line}
                </p>
              )
            )}
            {asked && (
              <Button
                size="touch"
                className="mb-1 w-full"
                onClick={() => openBrowserView(messageId, { takesOver: true })}
              >
                Take over
              </Button>
            )}
            {hasControl && (
              <div className="mt-1 mb-1 flex gap-2">
                <Button
                  variant="outline"
                  size="touch"
                  className="flex-1"
                  onClick={() => openBrowserView(messageId)}
                >
                  Open it
                </Button>
                <Button
                  size="touch"
                  className="flex-1"
                  disabled={changing !== null}
                  onClick={() => void giveBack()}
                >
                  Hand back
                </Button>
              </div>
            )}
            {browser.isMissed && !isLive && (
              <p className="text-muted-foreground text-detail pb-1">
                That page has closed by now. Ask me to open it again.
              </p>
            )}
            {!isLive && !isWorking && (
              <button
                type="button"
                onClick={() =>
                  useComposerUi.setState({
                    sheet: {
                      type: "steps",
                      target: { messageId, bubbleKey: "" },
                    },
                  })
                }
                className="press text-muted-foreground hover:text-foreground focus-visible:ring-ring text-detail rounded-control relative flex w-full items-end gap-2 pb-0.5 text-left outline-none after:absolute after:-inset-x-1 after:-inset-y-2 focus-visible:ring-2"
              >
                <span className="min-w-0 flex-1">
                  {done.length > 0 ? (
                    <DoneList done={done} />
                  ) : count > 0 ? (
                    `${count} ${count === 1 ? "step" : "steps"}`
                  ) : (
                    "What was done"
                  )}
                </span>
                <ChevronRight aria-hidden className="size-3.5 shrink-0" />
              </button>
            )}
          </div>
        </article>
      )}
    </div>
  );
}
