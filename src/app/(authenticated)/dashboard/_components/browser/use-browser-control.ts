"use client";

import { useCallback, useState } from "react";
import { trpc } from "~/clients/trpc";
import { showInfoToast } from "~/components/core/toast-notifications";
import { useConversationActions } from "../conversation/store/use-conversation-actions";
import { useDailyLimit } from "../conversation/store/use-daily-limit";
import { getLiveView } from "./live-views";
import { getErrorCode, showBrowserError } from "./show-browser-error";

/** For a page that is only just being opened. */
const OPEN_LIMIT_MS = 20_000;

export function useBrowserControl(messageId: string) {
  const { send } = useConversationActions();
  const isClosed = useDailyLimit() !== null;
  const takeOver = trpc.browser.takeOver.useMutation();
  const handBack = trpc.browser.handBack.useMutation();
  const [changing, setChanging] = useState<"taking" | "giving" | null>(null);

  const fail = useCallback(
    (error: unknown) => {
      if (getErrorCode(error) === "NOT_FOUND") {
        getLiveView(messageId).setClosed();
      }
      showBrowserError(error);
    },
    [messageId],
  );

  const take = async () => {
    const view = getLiveView(messageId);
    setChanging("taking");
    try {
      const session = await view.whenOpen(OPEN_LIMIT_MS);
      if (session) view.setState(await takeOver.mutateAsync({ session }));
      else showInfoToast("There is no open page to take over");
    } catch (error) {
      fail(error);
    } finally {
      setChanging(null);
    }
  };

  /** Resolves to whether the assistant has it again. */
  const giveBack = async (note = ""): Promise<boolean> => {
    const view = getLiveView(messageId);
    const session = view.store.getState().state?.session;
    if (!session) return false;
    setChanging("giving");
    try {
      view.setState(await handBack.mutateAsync({ session }));
      if (isClosed) {
        showInfoToast("Handed back. Write once you can again, and I'll go on.");
      } else {
        send({
          text: ["Done, go on.", note.trim()].filter(Boolean).join(" "),
          action: { type: "browser_done" },
        });
      }
      return true;
    } catch (error) {
      fail(error);
      return false;
    } finally {
      setChanging(null);
    }
  };

  return { take, giveBack, changing, fail };
}
