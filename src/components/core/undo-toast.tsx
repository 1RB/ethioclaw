"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "~/lib/utils";
import { Button } from "~/components/ui/button";
import { areToastsHeld, onToastsHeld } from "./toast-layer";

interface UndoToastProps {
  message: string;
  duration: number;
  onUndo: () => void;
  onExpire: () => void;
}

/** The time left stops while the toast is pressed, hovered or focused. */
export function UndoToast({
  message,
  duration,
  onUndo,
  onExpire,
}: UndoToastProps) {
  const [isPressed, setIsPressed] = useState(false);
  const isHidden = useSyncExternalStore(
    onToastsHeld,
    areToastsHeld,
    () => false,
  );
  const isHeld = isPressed || isHidden;
  const leftRef = useRef(duration);
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  useEffect(() => {
    if (isHeld) return;
    const startedAt = performance.now();
    const timer = setTimeout(() => onExpireRef.current(), leftRef.current);
    return () => {
      clearTimeout(timer);
      leftRef.current -= performance.now() - startedAt;
    };
  }, [isHeld]);

  useEffect(() => {
    const handleHide = () => {
      if (document.visibilityState === "hidden") onExpireRef.current();
    };
    document.addEventListener("visibilitychange", handleHide);
    return () => document.removeEventListener("visibilitychange", handleHide);
  }, []);

  const hold = () => setIsPressed(true);
  const release = () => setIsPressed(false);

  return (
    <div
      className={cn(
        "border-border bg-popover text-popover-foreground rounded-control shadow-overlay pointer-events-auto flex min-h-13 w-[min(356px,calc(100vw-24px))] items-center gap-2 border py-1 pr-1 pl-4 text-sm",
        isHidden && "invisible",
      )}
      onPointerEnter={hold}
      onPointerDown={hold}
      onPointerLeave={release}
      onPointerCancel={release}
      onFocus={hold}
      onBlur={release}
    >
      <p className="min-w-0 flex-1 py-2 break-words">{message}</p>
      <Button
        variant="ghost"
        className="text-signal hover:text-signal h-11 px-4"
        onClick={onUndo}
      >
        Undo
      </Button>
    </div>
  );
}
