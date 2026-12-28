"use client";

import { useEffect, useRef, useState } from "react";

interface VideoSlideProps {
  src: string;
  isCurrent: boolean;
}

/** A video with the controls of the browser, below the buttons of the viewer. */
export function VideoSlide({ src, isCurrent }: VideoSlideProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    // They tapped it to watch it. A browser that forbids that shows its button
    if (isCurrent) void ref.current?.play().catch(() => undefined);
    else ref.current?.pause();
  }, [isCurrent]);

  return (
    <div className="flex size-full items-center justify-center px-3 pt-[calc(env(safe-area-inset-top)+4.5rem)] pb-[calc(env(safe-area-inset-bottom)+1rem)]">
      {hasFailed ? (
        <p className="text-muted-foreground text-row text-center text-balance">
          It can&apos;t be played here. Download it to watch it.
        </p>
      ) : (
        <video
          ref={ref}
          src={src}
          controls
          playsInline
          preload="metadata"
          onClick={(event) => event.stopPropagation()}
          onError={() => setHasFailed(true)}
          className="rounded-panel max-h-full max-w-full outline-none"
        />
      )}
    </div>
  );
}
