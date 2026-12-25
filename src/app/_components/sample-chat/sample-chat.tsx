"use client";

import { useCallback, useRef, useState } from "react";
import { ChatIdentity } from "~/components/core/chat-header";
import { DEFAULT_ASSISTANT_NAME } from "~/lib/greeting";
import { cn } from "~/lib/utils";
import { INITIAL_STATE } from "./chat-state";
import { SampleBubble } from "./sample-bubble";
import { SampleCard } from "./sample-card";
import { SampleLines } from "./sample-lines";
import { SampleWorking } from "./sample-working";
import { useGlide } from "./use-glide";
import { useSampleChat } from "./use-sample-chat";

const FIRST_NEW_ID = INITIAL_STATE.nextId;

/** A conversation to play. It is scripted: nothing here talks to a server. */
export function SampleChat({ className }: { className?: string }) {
  const { items, phase, label, lines, isWaiting, isAnswering, dispatch } =
    useSampleChat();
  const [menu, setMenu] = useState<{
    id: number;
    place: "above" | "below";
  } | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  useGlide(scrollerRef, listRef);

  const handleMenu = useCallback(
    (id: number, place: "above" | "below" | null) =>
      setMenu((open) =>
        place ? { id, place } : open?.id === id ? null : open,
      ),
    [],
  );

  // What was pressed goes away, so its place in the page has to be kept.
  const focusList = () => listRef.current?.focus({ preventScroll: true });

  const newestFirst = [...items].reverse();
  const newest = {
    me: newestFirst.find((item) => item.kind === "me" && !item.isUnsent)?.id,
    them: newestFirst.find(({ kind }) => kind === "them")?.id,
  };
  const endsWithCard = items.at(-1)?.kind === "card";
  const hasOpenCard = items.some(
    (item) => item.kind === "card" && item.status === "pending",
  );

  return (
    <figure className={cn("min-w-0", className)}>
      <div className="border-border bg-background -mx-2 flex h-[40rem] flex-col overflow-hidden rounded-[1.75rem] border sm:mx-0">
        <div className="flex shrink-0 items-center gap-2 px-3 py-2.5 md:px-4">
          <ChatIdentity
            name={DEFAULT_ASSISTANT_NAME}
            status="Sample conversation"
          />
        </div>
        <div
          ref={scrollerRef}
          data-scroller
          className="flex min-h-0 flex-1 flex-col-reverse overflow-x-hidden overflow-y-auto [mask-image:linear-gradient(transparent,black_1.25rem)]"
        >
          <div
            ref={listRef}
            tabIndex={-1}
            role="log"
            aria-label="Sample conversation"
            className="flex shrink-0 flex-col gap-0.5 px-3 pt-2 pb-2 outline-none md:px-4"
          >
            {items.map((item, i) => {
              const isNew = item.id >= FIRST_NEW_ID;
              const joinsAbove = items[i - 1]?.kind === item.kind;
              const joinsBelow = items[i + 1]?.kind === item.kind;
              const gap = i > 0 && !joinsAbove ? "pt-2.5" : undefined;

              switch (item.kind) {
                case "me":
                  return item.isUnsent ? (
                    <div
                      key={item.id}
                      className="text-muted-foreground py-2 text-center text-[0.8125em]"
                    >
                      <p>You unsent a message</p>
                      {item.alreadyDone && (
                        <p>Already done: {item.alreadyDone}</p>
                      )}
                    </div>
                  ) : (
                    <div key={item.id} className={gap}>
                      <SampleBubble
                        side="me"
                        text={item.text}
                        badge={item.hasThumb ? "👍" : null}
                        joinsAbove={joinsAbove}
                        joinsBelow={joinsBelow}
                        isNew={isNew}
                        isNewest={newest.me === item.id}
                        menu={menu?.id === item.id ? menu.place : null}
                        onMenu={(place) => handleMenu(item.id, place)}
                        onReact={() => undefined}
                        onUnsend={() => {
                          setMenu(null);
                          focusList();
                          dispatch({ type: "unsend", id: item.id });
                        }}
                      />
                    </div>
                  );
                case "them":
                  return (
                    <div key={item.id} className={gap}>
                      <SampleBubble
                        side="them"
                        text={item.text}
                        badge={item.reaction}
                        joinsAbove={joinsAbove}
                        joinsBelow={joinsBelow}
                        isNew={isNew}
                        isNewest={newest.them === item.id}
                        menu={menu?.id === item.id ? menu.place : null}
                        onMenu={(place) => handleMenu(item.id, place)}
                        onReact={(reaction) =>
                          dispatch({ type: "react", id: item.id, reaction })
                        }
                        onUnsend={() => undefined}
                      />
                    </div>
                  );
                case "card":
                  return (
                    <SampleCard
                      key={item.id}
                      item={item}
                      isNew={isNew}
                      isEditing={editingId === item.id}
                      onEdit={(isEditing) =>
                        setEditingId(isEditing ? item.id : null)
                      }
                      onDecide={(isApproved, body) => {
                        setEditingId(null);
                        dispatch({
                          type: "decide",
                          id: item.id,
                          isApproved,
                          body,
                        });
                      }}
                    />
                  );
              }
            })}
            {/* The place of the dots, from the start. So a message moves the
                thread once, and an answered card stays under the finger */}
            {(isAnswering || endsWithCard) && (
              <div className="h-12.5 pt-2.5">
                {phase !== "idle" && <SampleWorking label={label} />}
              </div>
            )}
          </div>
        </div>
        <SampleLines
          lines={lines}
          isOver={lines.length === 0 && !isWaiting && !hasOpenCard}
          onSend={(line) => {
            focusList();
            dispatch({ type: "send", line });
          }}
          onRestart={() => {
            focusList();
            dispatch({ type: "restart" });
          }}
        />
      </div>
      <figcaption className="text-muted-foreground text-detail mt-3 text-center">
        Tap anything, nothing is really sent.
      </figcaption>
    </figure>
  );
}
