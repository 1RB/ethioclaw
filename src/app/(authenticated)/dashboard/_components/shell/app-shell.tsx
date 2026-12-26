"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useMediaQuery } from "~/components/core/use-media-query";
import { cn } from "~/lib/utils";
import { Info } from "../info/info";
import { focusRegion } from "./focus-region";
import { KeyboardShell } from "./keyboard-shell";
import { LeavingScreen } from "./leaving-screen";
import { INFO_PATH, THREAD_PATH } from "./screens";
import { ShellContext, type Shell } from "./shell-context";
import { Sidebar } from "./sidebar";
import { useEscape } from "./use-escape";
import { useScreenFocus } from "./use-screen-focus";
import { useScreenStack } from "./use-screen-stack";
import { useSky } from "./use-sky";

const SLIDE =
  "max-lg:transition-[translate] max-lg:duration-[350ms] max-lg:ease-spring-ui max-lg:will-change-[translate] motion-reduce:transition-none";
const LAYER = "bg-background absolute inset-0 outline-none";
const WINDOW =
  "lg:air lg:absolute lg:inset-x-0 lg:inset-y-3 lg:mx-auto lg:max-w-[62rem] lg:overflow-clip lg:[--air:var(--air-page)] lg:[--background:var(--air-page)] lg:transition-[opacity,scale] lg:duration-200 lg:ease-out motion-reduce:transition-none";

interface AppShellProps {
  conversation: React.ReactNode;
  /** They made the sidebar small before. */
  initialSidebarSmall: boolean;
  /** See `getDailyCheck`. */
  dailyCheck: string | null;
  children: React.ReactNode;
}

/**
 * The thread stays mounted under everything else. On phones Info and the pages
 * slide over it. From 1024px they open as a window over it, and the sidebar
 * beside that leads from one to the next. Info itself stays mounted under the
 * pages, so going back finds it as it was.
 */
export function AppShell({
  conversation,
  initialSidebarSmall,
  dailyCheck,
  children,
}: AppShellProps) {
  const router = useRouter();
  const sky = useSky();
  const { depth, from, isMoving, openInfo, goBack, closeAll, showPage } =
    useScreenStack();
  const isWide = useMediaQuery("(min-width: 64rem)");
  const isThreadCovered = depth > 0;

  const [hasInfo, setHasInfo] = useState(isThreadCovered);
  if (isThreadCovered && !hasInfo) setHasInfo(true);

  useEffect(() => {
    router.prefetch(THREAD_PATH);
    router.prefetch(INFO_PATH);
  }, [router]);

  const paneRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const sideRef = useRef<HTMLDivElement>(null);
  useScreenFocus({ depth, isThreadCovered, sideRef, paneRef });

  const isLeavingFieldRef = useRef(false);
  const returnFocusRef = useRef<Element | null>(null);

  // A covered thread can't hold the focus, so it moves along and comes back.
  useEffect(() => {
    if (!isThreadCovered) return;
    returnFocusRef.current = document.activeElement;
    const main = mainRef.current;
    const side = sideRef.current;
    paneRef.current?.focus({ preventScroll: true });
    return () => {
      const element = returnFocusRef.current;
      requestAnimationFrame(() => {
        const { activeElement } = document;
        // Search or voice may have opened with it, and have the focus now
        const isLeft =
          activeElement === document.body ||
          activeElement === main ||
          side?.contains(activeElement);
        if (!isLeft) return;
        // Focusing a text field would bring up the keyboard
        if (
          element instanceof HTMLElement &&
          element.isConnected &&
          !element.matches("textarea, input")
        ) {
          element.focus({ preventScroll: true });
        } else focusRegion(main);
      });
    };
  }, [isThreadCovered]);

  useEscape(isWide && isThreadCovered, closeAll);

  const shell = useMemo<Shell>(
    () => ({
      isThreadCovered,
      dailyCheck,
      goBack,
      openInfo,
      closeAll,
      showPage,
    }),
    [closeAll, dailyCheck, goBack, isThreadCovered, openInfo, showPage],
  );

  return (
    <ShellContext value={shell}>
      <KeyboardShell>
        <div
          data-sky={sky}
          className="sky relative flex h-full overflow-clip lg:gap-3 lg:p-3"
        >
          <Sidebar initialSmall={initialSidebarSmall} />
          <div className="max-lg:contents lg:relative lg:-my-3 lg:min-w-0 lg:flex-1">
            <main
              ref={mainRef}
              inert={isThreadCovered}
              className={cn(
                "outline-none max-lg:absolute max-lg:inset-0 lg:h-full lg:[--bubble-them:var(--air-bubble)]",
                "lg:transition-opacity lg:duration-200",
                isMoving && SLIDE,
                depth > 0 && "max-lg:-translate-x-1/5 lg:opacity-25",
                depth > 0 && !isMoving && "max-lg:invisible",
              )}
            >
              {conversation}
            </main>
            {/* Beside the window, a click leads back to the thread */}
            {isThreadCovered && (
              <div
                aria-hidden
                onPointerDown={() => {
                  isLeavingFieldRef.current =
                    document.activeElement?.matches("textarea, input") ?? false;
                }}
                onClick={() => {
                  // The first click only leaves the field, so no words are lost
                  if (!isLeavingFieldRef.current) closeAll();
                }}
                className="absolute -inset-x-3 inset-y-0 max-lg:hidden"
              />
            )}
            <div
              ref={sideRef}
              className={cn(
                "max-lg:contents",
                WINDOW,
                depth === 0 &&
                  // Only while it closes: hidden for a moment more, it couldn't take the focus
                  "lg:pointer-events-none lg:invisible lg:scale-[0.985] lg:opacity-0 lg:transition-[opacity,scale,visibility]",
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
                    "max-lg:motion-reduce:animate-pane-in",
                  depth === 0 && "max-lg:translate-x-full",
                  // Or it would show through as a page closes
                  depth === 0 && from === 2 && "lg:invisible",
                  depth === 2 && "max-lg:-translate-x-1/5 lg:invisible",
                  depth !== 1 &&
                    !(isMoving && from === 1) &&
                    "max-lg:invisible",
                )}
              >
                {hasInfo && <Info dailyCheck={dailyCheck} />}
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
                {/* The window has nothing to slide away for Info, only to close */}
                <LeavingScreen
                  isLeaving={isMoving && from === 2 && (!isWide || depth === 0)}
                >
                  {children}
                </LeavingScreen>
              </div>
            </div>
          </div>
        </div>
      </KeyboardShell>
    </ShellContext>
  );
}
