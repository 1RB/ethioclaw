"use client";

import {
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  type RefObject,
} from "react";
import Image from "next/image";
import { hasReducedMotion } from "../thread/glide";
import { getFileSource } from "./local-previews";
import { isVideo, type ShownFile } from "./shown-file";
import { VideoSlide } from "./video-slide";

export interface MediaTrackHandle {
  show: (index: number) => void;
}

interface MediaTrackProps {
  ref: RefObject<MediaTrackHandle | null>;
  items: ShownFile[];
  start: number;
  current: number;
  onChange: (index: number) => void;
  onClose: () => void;
}

/** One screen for each. A finger moves from one to the next as it scrolls anything. */
export function MediaTrack({
  ref,
  items,
  start,
  current,
  onChange,
  onClose,
}: MediaTrackProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const startRef = useRef(start);

  useLayoutEffect(() => {
    const track = trackRef.current;
    if (track) track.scrollLeft = startRef.current * track.clientWidth;
  }, []);

  useImperativeHandle(ref, () => ({
    show: (index) => {
      const track = trackRef.current;
      if (!track || index < 0 || index >= items.length) return;
      track.scrollTo({
        left: index * track.clientWidth,
        behavior: hasReducedMotion() ? "instant" : "smooth",
      });
    },
  }));

  return (
    <div
      ref={trackRef}
      onScroll={({ currentTarget: { scrollLeft, clientWidth } }) => {
        const index = Math.round(scrollLeft / (clientWidth || 1));
        if (index !== current && items[index]) onChange(index);
      }}
      className="flex size-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-contain [scrollbar-width:none]"
    >
      {items.map((item, i) => (
        <div
          key={i}
          onClick={onClose}
          className="relative size-full shrink-0 snap-center snap-always"
        >
          {/* The ones beside it are ready before they are asked for */}
          {Math.abs(i - current) > 1 ? null : isVideo(item) ? (
            <VideoSlide src={item.url} isCurrent={i === current} />
          ) : (
            <Image
              src={getFileSource(item)}
              alt={item.type === "file" ? item.name : "Photo"}
              fill
              unoptimized
              className="touch-[pan-x_pinch-zoom] object-contain"
            />
          )}
        </div>
      ))}
    </div>
  );
}
