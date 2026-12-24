"use client";

import { useLayoutEffect, useRef, type Ref } from "react";
import { getBubbleClass } from "~/app/(authenticated)/dashboard/_components/conversation/message/bubble-shape";
import { getFirstMessageText, type FirstMessage } from "~/lib/first-message";
import { DEFAULT_ASSISTANT_NAME, greeting } from "~/lib/greeting";
import { cn } from "~/lib/utils";

interface ArrivingThreadProps {
  message: FirstMessage;
  ref: Ref<HTMLDivElement>;
}

/**
 * Their message above the panel while the conversation loads. It has the sizes
 * of the real thread, which takes its place before the panel leaves.
 */
export function ArrivingThread({ message, ref }: ArrivingThreadProps) {
  const boxRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const box = boxRef.current;
    const sheet = box?.parentElement?.nextElementSibling;
    if (!box || !(sheet instanceof HTMLElement)) return;
    const measure = () =>
      box.style.setProperty("--sheet-top", `${-sheet.offsetTop}px`);
    measure();
    // It gets taller when the keyboard goes away
    const observer = new ResizeObserver(measure);
    observer.observe(sheet);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} aria-hidden className="pointer-events-none">
      <div
        ref={boxRef}
        className="absolute inset-x-0 bottom-(--sheet-top) flex h-[calc(var(--visible-height)-var(--sheet-top)-3.3125rem-env(safe-area-inset-top))] flex-col justify-end overflow-hidden transition-opacity duration-200 group-[:not([data-state=open])]/panel:opacity-0"
      >
        <div className="mx-auto flex w-full max-w-[46rem] flex-col px-3 pb-3 md:px-4">
          {greeting(DEFAULT_ASSISTANT_NAME).map((text, i, all) => (
            <p
              key={text}
              className={cn(
                getBubbleClass({
                  side: "them",
                  joinsAbove: i > 0,
                  joinsBelow: i < all.length - 1,
                }),
                "text-bubble w-fit max-w-[min(100%-2.75rem,40rem)] transition-opacity duration-200 starting:opacity-0",
                i > 0 && "mt-0.5",
              )}
            >
              {text}
            </p>
          ))}
          <p
            data-arriving-id={message.id}
            className={cn(
              getBubbleClass({
                side: "me",
                joinsAbove: false,
                joinsBelow: false,
              }),
              "text-bubble animate-bubble-send mt-3 w-fit max-w-[min(80%,34rem)] origin-bottom-right self-end [overflow-wrap:anywhere] break-words whitespace-pre-wrap",
            )}
          >
            {getFirstMessageText(message)}
          </p>
        </div>
      </div>
    </div>
  );
}
