"use client";

import { useEffect, useRef } from "react";
import { cn } from "~/lib/utils";
import { AssistantFace } from "../assistant-face";
import type { CatCue } from "./cat-act";
import { CatPlayer } from "./cat-player";

interface ActingFaceProps {
  cue: CatCue;
  size?: number;
  isWorking?: boolean;
  className?: string;
}

const REDUCED = "(prefers-reduced-motion: reduce)";

/**
 * The assistant, doing what it says it does. Whatever it shows has to be in
 * words close by, since this is only a picture.
 */
export function ActingFace({
  cue: { act, afterMs },
  size = 40,
  isWorking,
  className,
}: ActingFaceProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const playerRef = useRef<CatPlayer | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const player = new CatPlayer(
      canvas,
      size > 64 ? "large" : "small",
      () => window.matchMedia(REDUCED).matches,
    );
    playerRef.current = player;
    return () => {
      player.dispose();
      canvas.style.opacity = "0";
    };
  }, [size]);

  useEffect(() => {
    playerRef.current?.setCue({ act, afterMs });
  }, [act, afterMs, size]);

  return (
    <span
      aria-hidden
      style={{ width: size, height: size }}
      className={cn("relative block shrink-0 rounded-full", className)}
    >
      <AssistantFace size={size} isWorking={isWorking} />
      <canvas
        ref={canvasRef}
        className="absolute inset-0 size-full rounded-full opacity-0"
      />
    </span>
  );
}
