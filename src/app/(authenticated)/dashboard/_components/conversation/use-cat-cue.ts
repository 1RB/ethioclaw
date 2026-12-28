import { useEffect } from "react";
import type { CatAct, CatCue } from "~/components/core/cat/cat-act";
import { loadSheet } from "~/components/core/cat/load-sheet";
import { usePrivateTyping } from "../approval/use-private-typing";
import { useComposerUi } from "./store/use-composer-ui";
import { useConversation } from "./store/use-conversation";
import { useDailyLimit } from "./store/use-daily-limit";
import { useEnding } from "./use-ending";

/** Steps can be over in no time, and the cat shouldn't jump at each one. */
const STEP_MS = 350;
/** A quick answer needs no laptop. */
const THINKING_MS = 2500;
const PREPARE_MS = 5000;

/** What the cat beside the name does. It never shows what isn't so. */
export function useCatCue(): CatCue {
  const isOnline = useConversation((state) => state.isOnline);
  const isRunning = useConversation(({ run }) => run !== null);
  const step = useConversation(({ run }) => run?.act ?? null);
  const isAsking = useConversation(({ pending }) => pending.length > 0);
  const isTyping = usePrivateTyping(({ typingIn }) => typingIn !== null);
  const isClosed = useDailyLimit() !== null;
  const isCovered = useComposerUi((state) => state.isVoiceOpen);
  const ending = useEnding();

  // Once the connection is gone, the picture for it can't be fetched any more
  useEffect(() => {
    const timer = window.setTimeout(
      () => void loadSheet("problem", "small"),
      PREPARE_MS,
    );
    return () => window.clearTimeout(timer);
  }, []);

  const now = (act: CatAct | null): CatCue => ({ act, afterMs: 0 });
  if (isCovered) return now(null);
  if (isTyping) return now("private");
  if (!isOnline) return { act: "problem", afterMs: STEP_MS };
  if (step) return { act: step, afterMs: STEP_MS };
  // Still true while the reply that says so is being written
  if (ending === "done" && !isAsking && !isClosed) return now("done");
  if (isRunning) return { act: "working", afterMs: THINKING_MS };
  if (ending === "problem") return now("problem");
  if (isAsking) return { act: "asking", afterMs: STEP_MS };
  if (isClosed) return { act: "asleep", afterMs: STEP_MS };
  return now(null);
}
