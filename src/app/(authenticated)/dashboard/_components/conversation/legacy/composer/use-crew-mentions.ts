"use client";

import { useState } from "react";
import { trpc } from "~/clients/trpc";

const MENTION = /(?:^|\s)@([\p{L}\p{M}\p{N}_-]*)$/u;

interface UseCrewMentionsParams {
  text: string;
  caret: number;
  onPick: (start: number, end: number, mention: string) => void;
}

export function useCrewMentions({
  text,
  caret,
  onPick,
}: UseCrewMentionsParams) {
  const query = MENTION.exec(text.slice(0, caret))?.[1];
  const start = query === undefined ? -1 : caret - query.length - 1;

  const [dismissedStart, setDismissedStart] = useState(-1);
  const [active, setActive] = useState({ query: "", index: 0 });

  if (query === undefined && dismissedStart !== -1) setDismissedStart(-1);

  const isOpen = query !== undefined && start !== dismissedStart;
  const crew = trpc.assistant.listCrew.useQuery(undefined, { enabled: isOpen });

  const needle = query?.toLowerCase() ?? "";
  const matches = (crew.data ?? []).filter((member) =>
    member.name.toLowerCase().startsWith(needle),
  );
  // Typing starts the selection over at the top.
  const activeIndex =
    active.query === needle ? Math.min(active.index, matches.length - 1) : 0;

  const pick = (name: string) => onPick(start, caret, `@${name} `);

  /** Returns true when the key was used by the list. */
  const handleKey = (key: string): boolean => {
    if (!isOpen) return false;
    if (key === "Escape") {
      setDismissedStart(start);
      return true;
    }
    const current = matches[activeIndex];
    if (!current) return false;
    if (key === "ArrowDown" || key === "ArrowUp") {
      const step = key === "ArrowDown" ? 1 : -1;
      setActive({
        query: needle,
        index: (activeIndex + step + matches.length) % matches.length,
      });
      return true;
    }
    if (key === "Enter" || key === "Tab") {
      pick(current.name);
      return true;
    }
    return false;
  };

  return {
    // Once nothing matches, the "@" is just text.
    isOpen: isOpen && (matches.length > 0 || needle === ""),
    matches,
    hasCrew: (crew.data?.length ?? 0) > 0,
    isLoading: crew.isLoading,
    error: crew.error,
    activeIndex,
    pick,
    handleKey,
  };
}
