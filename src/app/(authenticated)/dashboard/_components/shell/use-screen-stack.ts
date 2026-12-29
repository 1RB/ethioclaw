"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  getDepth,
  getDoor,
  getParentPath,
  THREAD_PATH,
  type DoorPath,
  type ScreenDepth,
} from "./screens";
import {
  getPreviousPath,
  recordScreen,
  startScreenHistory,
} from "./screen-history";

/** As long as the longest screen transition, plus a frame. */
const MOTION_MS = 370;

interface ScreenStack {
  depth: ScreenDepth;
  /** The screen before this one. */
  from: ScreenDepth;
  /**
   * False after the browser's own Back: phones that swipe back have already
   * shown their own transition by then.
   */
  isMoving: boolean;
}

interface ShownStack extends ScreenStack {
  path: string;
}

/** Who started the navigation. The arrow goes through history too, but moves. */
type Origin = "app" | "arrow" | "browser";

export function useScreenStack() {
  const pathname = usePathname();
  const router = useRouter();
  const [origin, setOrigin] = useState<Origin>("app");
  // The thread and the doors are mounted already, so they show on the tap itself and
  // the address follows. Null once it has.
  const [ahead, setAhead] = useState<string | null>(null);
  // Where to end up while a step back is under way. Whatever is asked for until it
  // has landed only changes this. Null while none is.
  const [target, setTarget] = useState<string | null>(null);
  const [lastPathname, setLastPathname] = useState(pathname);
  const isFollowed = pathname !== lastPathname;
  if (isFollowed) {
    setLastPathname(pathname);
    setAhead(target);
  }

  const path = (isFollowed ? target : ahead) ?? pathname;
  const [shown, setShown] = useState<ShownStack>(() => {
    const depth = getDepth(path);
    return { path, depth, from: depth, isMoving: false };
  });
  if (path !== shown.path) {
    const depth = getDepth(path);
    setShown({
      path,
      depth,
      from: shown.depth,
      isMoving:
        origin !== "browser" &&
        (depth !== shown.depth || getDoor(path) !== getDoor(shown.path)),
    });
  }

  const recordedRef = useRef<string | null>(null);
  /** Where the navigation leads that takes the place of the current screen. */
  const replacingRef = useRef<string | null>(null);

  /**
   * A step back wherever the history has the way there, so Back never leads to
   * what was closed. `from` is the real address, since a navigation that is still
   * under way isn't in the history, and this one takes its place.
   */
  const travel = useCallback(
    (from: string, to: string, isUp: boolean) => {
      const previous = getPreviousPath();
      const isOverDoor =
        getDepth(from) === 2 && previous === getParentPath(from);
      if (
        getDepth(to) < getDepth(from) &&
        (previous === to || (isOverDoor && getDepth(to) === 1))
      ) {
        setOrigin("arrow");
        setTarget(to);
        router.back();
        return;
      }
      const isPush =
        from !== to && (from === THREAD_PATH || (to === THREAD_PATH && !isUp));
      replacingRef.current = isPush || from === to ? null : to;
      if (isPush) router.push(to);
      else router.replace(to);
    },
    [router],
  );

  useEffect(() => {
    if (recordedRef.current === pathname) return;
    const isFirst = recordedRef.current === null;
    recordedRef.current = pathname;
    if (isFirst) {
      startScreenHistory(pathname);
      return;
    }
    const isReplaced = replacingRef.current === pathname;
    replacingRef.current = null;
    recordScreen(
      pathname,
      isReplaced
        ? "replace"
        : target === null && origin === "app"
          ? "push"
          : "pop",
    );
    // One that was faster than the step back, which still comes
    if (isReplaced && target !== null) return;
    setOrigin("app");
    setTarget(null);
    if (target !== null && target !== pathname) travel(pathname, target, false);
  }, [pathname, origin, target, travel]);

  useEffect(() => {
    if (!shown.isMoving) return;
    const timer = setTimeout(
      () => setShown((stack) => ({ ...stack, isMoving: false })),
      MOTION_MS,
    );
    return () => clearTimeout(timer);
  }, [shown]);

  useEffect(() => {
    const handlePop = () =>
      setOrigin((current) => (current === "arrow" ? current : "browser"));
    // Runs before the click reaches a link or the arrow.
    const handleClick = () => setOrigin("app");
    window.addEventListener("popstate", handlePop);
    document.addEventListener("click", handleClick, true);
    return () => {
      window.removeEventListener("popstate", handlePop);
      document.removeEventListener("click", handleClick, true);
    };
  }, []);

  const goTo = useCallback(
    (next: string, isUp: boolean) => {
      if (path === next) return;
      setAhead(next);
      if (target === null) travel(pathname, next, isUp);
      else setTarget(next);
    },
    [path, pathname, target, travel],
  );

  /** From one door to the other, or from a page, Back still leads to the thread. */
  const openDoor = useCallback((door: DoorPath) => goTo(door, false), [goTo]);
  /** From one page of the window to another. Its list says so at once. */
  const switchPage = useCallback((page: string) => goTo(page, false), [goTo]);
  const closeAll = useCallback(() => goTo(THREAD_PATH, false), [goTo]);
  const goBack = useCallback(
    () => goTo(getParentPath(path), true),
    [goTo, path],
  );

  const { depth, from, isMoving } = shown;
  return {
    depth,
    from,
    isMoving,
    door: getDoor(shown.path),
    path: shown.path,
    openDoor,
    switchPage,
    goBack,
    closeAll,
  };
}
