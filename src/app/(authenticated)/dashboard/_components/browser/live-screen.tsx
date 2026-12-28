"use client";

import { useEffect, useRef } from "react";
import { cn } from "~/lib/utils";
import type { LiveFrame } from "./live-view";
import { getLiveView } from "./live-views";

interface LiveScreenProps {
  messageId: string;
  /** Holds the picture still, such as behind a blur. */
  isPaused?: boolean;
  className?: string;
}

/**
 * The page as it is right now. It is drawn on a canvas and outside of React: a
 * picture that is replaced several times a second would flicker otherwise.
 */
export function LiveScreen({
  messageId,
  isPaused = false,
  className,
}: LiveScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (isPaused) return;
    let isGone = false;
    let isDrawing = false;
    let next: LiveFrame | null = null;

    const draw = async () => {
      if (isDrawing) return;
      isDrawing = true;
      while (next && !isGone) {
        const { image, width, height } = next;
        next = null;
        const picture = new Image();
        picture.src = `data:image/jpeg;base64,${image}`;
        const isWhole = await picture.decode().then(
          () => true,
          () => false,
        );
        const canvas = canvasRef.current;
        if (!isWhole || isGone || !canvas) continue;
        // Setting a size clears it, even the same one
        if (canvas.width !== width) canvas.width = width;
        if (canvas.height !== height) canvas.height = height;
        canvas.getContext("2d")?.drawImage(picture, 0, 0, width, height);
        canvas.dataset.drawn = "";
      }
      isDrawing = false;
    };

    const stop = getLiveView(messageId).onFrame((frame) => {
      next = frame;
      void draw();
    });
    return () => {
      isGone = true;
      stop();
    };
  }, [messageId, isPaused]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className={cn(
        "absolute inset-0 size-full object-contain opacity-0 transition-opacity duration-300 data-drawn:opacity-100",
        className,
      )}
    />
  );
}
