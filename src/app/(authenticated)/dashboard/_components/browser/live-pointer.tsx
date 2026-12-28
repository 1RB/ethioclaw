"use client";

import { useEffect, useRef } from "react";
import { cn } from "~/lib/utils";
import { hasReducedMotion } from "../conversation/thread/glide";
import type { LivePointer as Pointer } from "./live-view";
import { PAGE_SIZE } from "./page-size";

/** As long as the browser waits before it presses. */
const ARRIVE_MS = 250;

interface LivePointerProps {
  pointer: Pointer | null;
  size: { width: number; height: number } | null;
  className?: string;
}

/** Where the assistant points on the page, with a ring where it presses. */
export function LivePointer({ pointer, size, className }: LivePointerProps) {
  const ringRef = useRef<HTMLSpanElement>(null);
  const { width, height } = size ?? PAGE_SIZE;

  useEffect(() => {
    if (!pointer?.isPress) return;
    const ring = ringRef.current?.animate(
      hasReducedMotion()
        ? { opacity: [0, 0.6, 0] }
        : { opacity: [0.7, 0], scale: [0.3, 1.6] },
      { duration: 520, delay: ARRIVE_MS, easing: "ease-out" },
    );
    return () => ring?.cancel();
  }, [pointer]);

  // The box is as large as the page, so its own size is what a share of it means
  const x = pointer ? (pointer.x / width) * 100 : 62;
  const y = pointer ? (pointer.y / height) * 100 : 70;
  return (
    <span
      aria-hidden
      style={{ translate: `${x}% ${y}%` }}
      className={cn(
        "pointer-events-none absolute inset-0 transition-[translate,opacity] duration-250 ease-out",
        pointer === null && "opacity-0",
        className,
      )}
    >
      <span className="absolute scale-(--unscale,1)">
        <span
          ref={ringRef}
          className="bg-signal/40 ring-signal absolute -top-5 -left-5 size-10 rounded-full opacity-0 ring-2"
        />
        {/* A light edge and a dark body, to be seen on any page */}
        <svg
          viewBox="0 0 24 24"
          className="absolute -top-px -left-px size-5 fill-black stroke-white stroke-[1.75] drop-shadow-sm"
        >
          <path strokeLinejoin="round" d="M2 2 8.6 21.2 12.4 13 20.6 9.2Z" />
        </svg>
      </span>
    </span>
  );
}
