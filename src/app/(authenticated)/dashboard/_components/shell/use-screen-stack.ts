"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  getDepth,
  getParentPath,
  INFO_PATH,
  THREAD_PATH,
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
  // The thread and Info are mounted already, so they show on the tap itself and
  // the address follows. Null once it has.
  const [ahead, setAhead] = useState<string | null>(null);
  const [lastPathname, setLastPathname] = useState(pathname);
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setAhead(null);
  }

  const path = pathname === lastPathname ? (ahead ?? pathname) : pathname;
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
      isMoving: origin !== "browser" && depth !== shown.depth,
    });
  }

  const recordedRef = useRef<string | null>(null);
  const isReplacingRef = useRef(false);

  useEffect(() => {
    if (recordedRef.current === pathname) return;
    const isFirst = recordedRef.current === null;
    recordedRef.current = pathname;
    if (isFirst) {
      startScreenHistory(pathname);
      return;
    }
    recordScreen(
      pathname,
      isReplacingRef.current ? "replace" : origin === "app" ? "push" : "pop",
    );
    isReplacingRef.current = false;
    setOrigin("app");
  }, [pathname, origin]);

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

  /** A second tap on the arrow, before the address followed the first. */
  const isQueuedRef = useRef(false);

  const openInfo = useCallback(() => {
    if (path === INFO_PATH) return;
    setAhead(INFO_PATH);
    router.push(INFO_PATH);
  }, [path, router]);

  const closeAll = useCallback(() => {
    if (path === THREAD_PATH) return;
    setAhead(THREAD_PATH);
    router.push(THREAD_PATH);
  }, [path, router]);

  const showPage = useCallback(() => setAhead(null), []);

  const goBack = useCallback(() => {
    if (path !== pathname) {
      isQueuedRef.current = true;
      return;
    }
    const parent = getParentPath(pathname);
    setOrigin("arrow");
    setAhead(parent);
    if (getPreviousPath() === parent) {
      router.back();
    } else {
      isReplacingRef.current = true;
      router.replace(parent);
    }
  }, [path, pathname, router]);

  useEffect(() => {
    if (!isQueuedRef.current || path !== pathname) return;
    isQueuedRef.current = false;
    if (getDepth(path) > 0) goBack();
  }, [goBack, path, pathname]);

  const { depth, from, isMoving } = shown;
  return { depth, from, isMoving, openInfo, goBack, closeAll, showPage };
}
