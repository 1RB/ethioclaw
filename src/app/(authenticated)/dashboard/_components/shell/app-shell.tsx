"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useMediaQuery } from "~/components/core/use-media-query";
import { cn } from "~/lib/utils";
import { Info } from "../info/info";
import { KeyboardShell } from "./keyboard-shell";
import { LeavingScreen } from "./leaving-screen";
import { INFO_PATH, THREAD_PATH } from "./screens";
import { ShellContext, type Shell } from "./shell-context";
import { INFO_CLOSED_COOKIE, saveShellPreference } from "./shell-preferences";
import { Sidebar } from "./sidebar";
import { useScreenFocus } from "./use-screen-focus";
import { useScreenStack } from "./use-screen-stack";
import { useSky } from "./use-sky";

const SLIDE =
  "max-lg:transition-[translate] max-lg:duration-[350ms] max-lg:ease-spring-ui max-lg:will-change-[translate] motion-reduce:transition-none";
const LAYER = "bg-background absolute inset-0 outline-none";
const PANE =
  "lg:air lg:relative lg:w-[380px] lg:shrink-0 lg:overflow-clip lg:[--air:var(--air-page)] lg:[--background:var(--air-page)]";

interface AppShellProps {
  conversation: React.ReactNode;
  /** The person closed the side pane before. */
  initialInfoClosed: boolean;
  /** They made the sidebar small before. */
  initialSidebarSmall: boolean;
  /** See `getDailyCheck`. */
  dailyCheck: string | null;
  children: React.ReactNode;
}

/**
 * The thread stays mounted under everything else. On phones Info and the pages
 * slide over it. From 1024px they float beside it, as the sidebar that leads to
 * them does. Info itself stays mounted under the pages, so going back finds it
 * as it was.
 */
export function AppShell({
  conversation,
  initialInfoClosed,
  initialSidebarSmall,
  dailyCheck,
  children,
}: AppShellProps) {
  const router = useRouter();
  const sky = useSky();
  const { depth, from, isMoving, openInfo, goBack } = useScreenStack();
  const isBeside = useMediaQuery("(min-width: 64rem)");
  const isRoomy = useMediaQuery("(min-width: 75rem)");
  const [isInfoClosed, setIsInfoClosed] = useState(initialInfoClosed);

  const isInfoDefault = depth === 0 && !isInfoClosed;
  const isPaneOpen = depth > 0 || (isRoomy && isInfoDefault);
  const isThreadCovered = depth > 0 && !isBeside;

  const [hasInfo, setHasInfo] = useState(isPaneOpen);
  if (isPaneOpen && !hasInfo) setHasInfo(true);

  useEffect(() => {
    router.prefetch(THREAD_PATH);
    router.prefetch(INFO_PATH);
  }, [router]);

  const paneRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const sideRef = useRef<HTMLDivElement>(null);
  useScreenFocus({
    depth,
    isPaneOpen,
    isThreadCovered,
    mainRef,
    sideRef,
    paneRef,
  });

  const returnFocusRef = useRef<Element | null>(null);

  // A covered thread can't hold the focus, so it moves along and comes back.
  useEffect(() => {
    if (!isThreadCovered) return;
    returnFocusRef.current = document.activeElement;
    const main = mainRef.current;
    paneRef.current?.focus({ preventScroll: true });
    return () => {
      const element = returnFocusRef.current;
      // Focusing a text field would bring up the keyboard
      if (
        element instanceof HTMLElement &&
        !element.matches("textarea, input")
      ) {
        requestAnimationFrame(() => {
          const { activeElement } = document;
          // Search or voice may have opened with it, and have the focus now
          if (activeElement === document.body || activeElement === main) {
            element.focus({ preventScroll: true });
          }
        });
      }
    };
  }, [isThreadCovered]);

  const shell = useMemo<Shell>(() => {
    const rememberClosed = (isClosed: boolean) => {
      setIsInfoClosed(isClosed);
      saveShellPreference(INFO_CLOSED_COOKIE, isClosed);
    };
    return {
      isPaneOpen,
      isThreadCovered,
      dailyCheck,
      goBack,
      openInfo: () => {
        if (isRoomy) rememberClosed(false);
        if (!isRoomy || depth > 0) openInfo();
      },
      closePane: () => {
        if (isRoomy) rememberClosed(true);
        if (depth > 0) router.push(THREAD_PATH);
      },
    };
  }, [
    dailyCheck,
    depth,
    goBack,
    isPaneOpen,
    isRoomy,
    isThreadCovered,
    openInfo,
    router,
  ]);

  return (
    <ShellContext value={shell}>
      <KeyboardShell>
        <div
          data-sky={sky}
          className="sky relative flex h-full overflow-clip lg:gap-3 lg:p-3"
        >
          <Sidebar initialSmall={initialSidebarSmall} />
          <main
            ref={mainRef}
            inert={isThreadCovered}
            className={cn(
              "min-w-0 flex-1 outline-none max-lg:absolute max-lg:inset-0 lg:-my-3 lg:[--bubble-them:var(--air-bubble)]",
              isMoving && SLIDE,
              depth > 0 && "max-lg:-translate-x-1/5",
              depth > 0 && !isMoving && "max-lg:invisible",
            )}
          >
            {conversation}
          </main>
          <div
            ref={sideRef}
            className={cn(
              "max-lg:contents",
              PANE,
              depth === 0 &&
                (isInfoClosed ? "lg:hidden" : "lg:max-[75rem]:hidden"),
            )}
          >
            <div
              ref={depth === 1 ? paneRef : undefined}
              tabIndex={-1}
              className={cn(
                LAYER,
                isMoving && cn(SLIDE, "max-lg:shadow-overlay"),
                isMoving &&
                  depth === 1 &&
                  "lg:animate-pane-in max-lg:motion-reduce:animate-pane-in",
                depth === 0 && "max-lg:translate-x-full",
                depth === 2 && "max-lg:-translate-x-1/5 lg:invisible",
                depth !== 1 && !(isMoving && from === 1) && "max-lg:invisible",
              )}
            >
              {(hasInfo || isInfoDefault) && (
                <Info isLoaded={hasInfo} dailyCheck={dailyCheck} />
              )}
            </div>
            <div
              ref={depth === 2 ? paneRef : undefined}
              tabIndex={-1}
              className={cn(
                LAYER,
                "z-10",
                isMoving &&
                  depth === 2 &&
                  cn(
                    SLIDE,
                    "max-lg:shadow-overlay lg:animate-pane-in max-lg:motion-reduce:animate-pane-in",
                  ),
                depth !== 2 &&
                  (isMoving && from === 2
                    ? // Holds the picture that slides out over Info
                      "pointer-events-none bg-transparent"
                    : "invisible max-lg:translate-x-full"),
              )}
            >
              <LeavingScreen isLeaving={isMoving && from === 2}>
                {children}
              </LeavingScreen>
            </div>
          </div>
        </div>
      </KeyboardShell>
    </ShellContext>
  );
}
