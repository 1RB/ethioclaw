"use client";

import { useCallback, useRef, useState } from "react";
import { INITIAL_STATE } from "./chat-state";
import { SampleBubble } from "./sample-bubble";
import { SampleCard } from "./sample-card";
import { SampleDots } from "./sample-dots";
import { SampleLines } from "./sample-lines";
import { useGlide } from "./use-glide";
import { useSampleChat } from "./use-sample-chat";

const FIRST_NEW_ID = INITIAL_STATE.nextId;

/** A conversation to play. It is scripted: nothing here talks to a server. */
export function SampleChat() {
  const { items, phase, label, lines, isWaiting, dispatch } = useSampleChat();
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
  const hasOpenCard = items.some(
    (item) => item.kind === "card" && item.status === "pending",
  );

  return (
    <figure className="border-border bg-background -mx-2 flex h-[41rem] min-w-0 flex-col overflow-hidden rounded-[1.75rem] border text-[clamp(1rem,0.85rem+0.5vw,1.375rem)] sm:mx-0 md:h-[clamp(38rem,31rem+12vw,46rem)]">
      <figcaption className="border-border shrink-0 border-b px-4 py-3 text-base/6 md:px-6">
        <span className="font-semibold">Sample conversation.</span>{" "}
        <span className="text-muted-foreground">
          Tap anything, nothing is really sent.
        </span>
      </figcaption>
      <div
        ref={scrollerRef}
        data-scroller
        className="flex min-h-0 flex-1 flex-col-reverse overflow-x-hidden overflow-y-auto"
      >
        <div
          ref={listRef}
          tabIndex={-1}
          role="log"
          aria-label="Sample conversation"
          className="flex shrink-0 flex-col gap-0.5 px-3 pt-4 pb-2 outline-none md:px-5"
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
          {phase !== "idle" && (
            <div className="pt-2.5">
              <SampleDots label={label} />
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
    </figure>
  );
}
