"use client";

import { useEffect, useRef } from "react";
import { hasReducedMotion } from "../conversation/thread/glide";
import { useOpenRow } from "./use-open-row";

/** For the element of a row that something else can lead to. */
export function useRowRef<T extends HTMLElement>(id: string) {
  const ref = useRef<T>(null);
  const isSought = useOpenRow(({ soughtId }) => soughtId === id);

  useEffect(() => {
    if (!isSought) return;
    ref.current?.scrollIntoView({
      block: "start",
      behavior: hasReducedMotion() ? "auto" : "smooth",
    });
    useOpenRow.setState({ soughtId: null });
  }, [isSought]);

  return ref;
}
