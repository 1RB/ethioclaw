"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { useMediaQuery } from "~/components/core/use-media-query";
import { cn } from "~/lib/utils";
import { SettingsDoor } from "../../settings/_components/settings-door";
import { SearchSide } from "../conversation/search/search-side";
import { useComposerUi } from "../conversation/store/use-composer-ui";
import { glide } from "../conversation/thread/glide";
import { Today } from "../today/today";
import { useTodaySync } from "../today/use-today-sync";
import { focusRegion } from "./focus-region";
import { KeyboardShell } from "./keyboard-shell";
import { LeavingScreen } from "./leaving-screen";
import { MarginNotes } from "./margin-notes";
import {
  SETTINGS_PATH,
  THREAD_PATH,
  TODAY_PATH,
  type DoorPath,
} from "./screens";
import { ShellContext, type Shell } from "./shell-context";
import { useEscape } from "./use-escape";
import { useOpenRow } from "./use-open-row";
import { useScreenFocus } from "./use-screen-focus";
import { useScreenStack } from "./use-screen-stack";
import { useSky } from "./use-sky";

const LAYER = "max-lg:sky-page max-lg:z-30 absolute inset-0 outline-none";
/** On phones a door comes a little way up while the thread steps back. */
const RISE =
  "max-lg:transition-[opacity,scale,translate] max-lg:duration-280 max-lg:ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-opacity motion-reduce:duration-120";
/**
 * Only for what goes away. What comes has to be visible in its first frame, or it
 * can't take the focus.
 */
const SINK =
  "max-lg:transition-[opacity,scale,translate,visibility] motion-reduce:transition-[opacity,visibility]";
/** A page behind it comes from the side. */
const SLIDE =
  "max-lg:transition-[translate] max-lg:duration-[350ms] max-lg:ease-spring-ui max-lg:will-change-[translate] motion-reduce:transition-none";
const PANE =
  "max-lg:contents lg:absolute lg:inset-y-0 lg:left-0 lg:w-(--pane) lg:transition-[opacity,translate] lg:duration-200 lg:ease-out motion-reduce:lg:transition-opacity";

interface AppShellProps {
  conversation: React.ReactNode;
  assistantName: string;
  /** What the account is known by, for Settings. */
  accountLabel: string;
  /** See `getDailyCheck`. */
  dailyCheck: string | null;
  children: React.ReactNode;
}

/**
 * The thread is always mounted, and two doors lead away from it: Today and
 * Settings. On phones they cover it. From 1024px they open beside it, on the
 * same light, and the thread moves over but stays in use. Both stay mounted once
 * they were open, so going back from a page finds them as they were.
 */
export function AppShell({
  conversation,
  assistantName,
  accountLabel,
  dailyCheck,
  children,
}: AppShellProps) {
  const router = useRouter();
  const sky = useSky();
  const stack = useScreenStack();
  const { depth, from, isMoving, door, goBack, closeAll } = stack;
  const { openDoor: showDoor } = stack;
  const isWide = useMediaQuery("(min-width: 64rem)");
  const isSearching = useComposerUi((state) => state.isSearchOpen) && isWide;
  const isOpen = depth > 0;
  const isThreadCovered = isOpen && !isWide;
  const hasPane = isOpen || isSearching;

  // The last one stays until it has faded
  const [shownDoor, setShownDoor] = useState(door);
  const [openedBefore, setOpenedBefore] = useState<DoorPath[]>([]);
  if (door && door !== shownDoor) setShownDoor(door);
  if (door && !openedBefore.includes(door)) {
    setOpenedBefore([...openedBefore, door]);
  }

  useEffect(() => {
    router.prefetch(THREAD_PATH);
    router.prefetch(TODAY_PATH);
    router.prefetch(SETTINGS_PATH);
  }, [router]);

  const paneRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const sideRef = useRef<HTMLDivElement>(null);
  useScreenFocus({ depth, isOpen, sideRef, paneRef });

  // The thread is in its new place at once, and only the way there is drawn
  const hadPaneRef = useRef(hasPane);
  useLayoutEffect(() => {
    const [main, side] = [mainRef.current, sideRef.current];
    if (hadPaneRef.current === hasPane) return;
    hadPaneRef.current = hasPane;
    if (!isWide || !main || !side) return;
    glide(main, ((hasPane ? -1 : 1) * side.offsetWidth) / 2, "x");
  }, [hasPane, isWide]);

  const returnFocusRef = useRef<Element | null>(null);

  // The focus moves along into what opens, and back to what opened it
  useEffect(() => {
    if (!isOpen) return;
    returnFocusRef.current = document.activeElement;
    const main = mainRef.current;
    const side = sideRef.current;
    paneRef.current?.focus({ preventScroll: true });
    return () => {
      const element = returnFocusRef.current;
      requestAnimationFrame(() => {
        const { activeElement } = document;
        // Search, voice or the message field may have it by now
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
  }, [isOpen]);

  useEscape(isWide && isOpen && !isSearching, closeAll);

  const openDoor = useCallback(
    (next: DoorPath, rowId?: string) => {
      if (rowId) useOpenRow.getState().show(rowId);
      useComposerUi.setState({ isSearchOpen: false });
      showDoor(next);
    },
    [showDoor],
  );

  // An address can lead to a row, such as an old link to a panel
  useEffect(() => {
    const rowId = window.location.hash.slice(1);
    if (rowId) useOpenRow.getState().show(rowId);
  }, []);

  const openedDoor = depth === 1 ? door : null;
  useTodaySync(openedDoor === TODAY_PATH);

  const shell = useMemo<Shell>(
    () => ({
      isThreadCovered,
      openedDoor: isSearching ? null : openedDoor,
      dailyCheck,
      openDoor,
      goBack,
      closeAll,
    }),
    [
      closeAll,
      dailyCheck,
      goBack,
      isSearching,
      isThreadCovered,
      openDoor,
      openedDoor,
    ],
  );

  const renderDoor = (path: DoorPath, content: React.ReactNode) => {
    const isShown = openedDoor === path;
    const isLast = shownDoor === path;
    // A page is still on its way over it
    const isUnder = isLast && depth === 2 && from === 1 && isMoving;
    const isFading = isLast && depth === 0 && from === 1;
    return (
      <div
        ref={isShown ? paneRef : undefined}
        tabIndex={-1}
        className={cn(
          LAYER,
          isMoving && depth < 2 && from < 2 && cn(RISE, !isShown && SINK),
          !isShown &&
            !isUnder &&
            "max-lg:pointer-events-none max-lg:invisible max-lg:translate-y-4 max-lg:opacity-0",
          ((!isShown && !isFading) || isSearching) && "lg:invisible",
        )}
      >
        {openedBefore.includes(path) && content}
      </div>
    );
  };

  return (
    <ShellContext value={shell}>
      <KeyboardShell>
        <div
          data-sky={sky}
          className="sky relative h-full overflow-clip lg:[--pane:23rem] xl:[--pane:26rem] min-[90rem]:[--pane:30rem]"
        >
          <MarginNotes isHidden={hasPane} dailyCheck={dailyCheck} />
          <div
            ref={sideRef}
            className={cn(
              PANE,
              !hasPane &&
                "lg:pointer-events-none lg:invisible lg:-translate-x-3 lg:opacity-0 lg:transition-[opacity,translate,visibility] motion-reduce:lg:transition-[opacity,visibility]",
            )}
          >
            {isSearching && (
              <div className="absolute inset-0 z-20">
                <SearchSide />
              </div>
            )}
            {renderDoor(
              TODAY_PATH,
              <Today assistantName={assistantName} dailyCheck={dailyCheck} />,
            )}
            {renderDoor(
              SETTINGS_PATH,
              <SettingsDoor
                assistantName={assistantName}
                accountLabel={accountLabel}
              />,
            )}
            <div
              ref={depth === 2 ? paneRef : undefined}
              tabIndex={-1}
              className={cn(
                LAYER,
                "z-10 max-lg:z-40",
                isSearching && "lg:invisible",
                isMoving &&
                  depth === 2 &&
                  cn(
                    SLIDE,
                    "max-lg:shadow-overlay lg:animate-pane-in max-lg:motion-reduce:animate-pane-in",
                  ),
                depth !== 2 &&
                  (isMoving && from === 2
                    ? // Holds the picture that slides out over the door,
                      // on phones. A pane shows the door at once
                      cn(
                        "pointer-events-none bg-transparent bg-none",
                        depth === 1 && "lg:invisible",
                      )
                    : "invisible max-lg:translate-x-full"),
              )}
            >
              {/* A pane has nothing to slide away for a door, only to close */}
              <LeavingScreen
                isLeaving={isMoving && from === 2 && (!isWide || depth === 0)}
              >
                {children}
              </LeavingScreen>
            </div>
          </div>
          <main
            ref={mainRef}
            inert={isThreadCovered}
            className={cn(
              "absolute inset-0 outline-none lg:[--bubble-them:var(--air-bubble)]",
              hasPane && "lg:left-(--pane)",
              isMoving && RISE,
              isOpen && "max-lg:scale-[0.97] max-lg:opacity-0",
              isOpen && !isMoving && "max-lg:invisible",
            )}
          >
            {conversation}
          </main>
        </div>
      </KeyboardShell>
    </ShellContext>
  );
}
