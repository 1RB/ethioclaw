"use client";

import { useRef, useState } from "react";
import { Download, Pause, Play } from "lucide-react";
import moment from "moment";
import type { ThreadFilePart } from "~/server/api/routers/conversation/thread-message";
import { formatSize } from "~/server/files/format-size";
import { cn } from "~/lib/utils";
import { getBubbleClass, type BubbleShape } from "../message/bubble-shape";
import { FileName } from "./file-name";
import { getFileKind } from "./get-file-kind";
import { saveFile } from "./save-file";

const HOUR = 3600;

/** Two recordings at once are none. */
let playing: HTMLAudioElement | null = null;

function formatTime(seconds: number): string {
  return moment
    .utc(seconds * 1000)
    .format(seconds >= HOUR ? "H:mm:ss" : "m:ss");
}

interface AudioCardProps extends BubbleShape {
  file: ThreadFilePart;
}

/**
 * A recording that plays in its place. Nothing is loaded before that, except how
 * long a voice message is.
 */
export function AudioCard({ file, ...shape }: AudioCardProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const wasAskedRef = useRef(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const [time, setTime] = useState(0);
  const [length, setLength] = useState<number | null>(null);
  const name = file.isVoice ? "Voice message" : file.name;
  const { label } = getFileKind(file);
  const Icon = isPlaying ? Pause : Play;

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.paused) return audio.pause();
    wasAskedRef.current = true;
    setHasFailed(false);
    if (audio.error) audio.load();
    // Its error event says what went wrong
    void audio.play().catch(() => undefined);
  };

  return (
    <div
      className={cn(
        getBubbleClass(shape),
        "flex w-72 max-w-full items-center gap-3 p-2 pr-1",
      )}
    >
      <audio
        ref={audioRef}
        src={file.url}
        preload={file.isVoice ? "metadata" : "none"}
        onPlay={({ currentTarget }) => {
          if (playing !== currentTarget) playing?.pause();
          playing = currentTarget;
          setIsPlaying(true);
        }}
        onPause={() => setIsPlaying(false)}
        onEnded={({ currentTarget }) => {
          currentTarget.currentTime = 0;
          setTime(0);
        }}
        onTimeUpdate={({ currentTarget }) => setTime(currentTarget.currentTime)}
        onDurationChange={({ currentTarget: { duration } }) =>
          setLength(Number.isFinite(duration) ? duration : null)
        }
        onError={() => {
          setIsPlaying(false);
          // Before that, only its length couldn't be asked for
          setHasFailed(wasAskedRef.current);
        }}
      />
      <button
        type="button"
        aria-label={`${isPlaying ? "Pause" : "Play"} ${name}`}
        onClick={toggle}
        className="press focus-visible:ring-ring flex size-11 shrink-0 items-center justify-center rounded-full bg-current/10 outline-none focus-visible:ring-2"
      >
        <Icon
          aria-hidden
          className={cn("size-5 fill-current", !isPlaying && "translate-x-px")}
        />
      </button>
      <div className="min-w-0 flex-1">
        <p className="text-row font-medium">
          <FileName name={name} />
        </p>
        {!hasFailed && (
          <div className="relative my-1 h-[3px] rounded-full bg-current/20">
            <input
              type="range"
              aria-label="Position"
              aria-valuetext={`${formatTime(time)} of ${formatTime(length ?? 0)}`}
              disabled={length === null}
              min={0}
              max={length ?? 1}
              step="any"
              value={Math.min(time, length ?? 1)}
              onChange={({ target }) => {
                const next = target.valueAsNumber;
                if (audioRef.current) audioRef.current.currentTime = next;
                setTime(next);
              }}
              className="peer absolute inset-x-0 -top-3.5 h-8 w-full cursor-pointer opacity-0 disabled:cursor-default"
            />
            <span
              aria-hidden
              style={{ transform: `scaleX(${length ? time / length : 0})` }}
              className="pointer-events-none block h-full origin-left rounded-full bg-current"
            />
            <span
              aria-hidden
              className="peer-focus-visible:ring-ring pointer-events-none absolute -inset-1 rounded-full peer-focus-visible:ring-2"
            />
          </div>
        )}
        <p className="text-detail tabular-nums opacity-70">
          {hasFailed
            ? "It can't be played here"
            : length === null
              ? file.isVoice
                ? formatSize(file.size)
                : `${label} · ${formatSize(file.size)}`
              : time > 0 || isPlaying
                ? `${formatTime(time)} / ${formatTime(length)}`
                : formatTime(length)}
        </p>
      </div>
      <button
        type="button"
        aria-label={`Download ${name}`}
        onClick={() => saveFile(file)}
        className="press focus-visible:ring-ring flex size-11 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-2"
      >
        <Download aria-hidden className="size-4.5 opacity-70" />
      </button>
    </div>
  );
}
