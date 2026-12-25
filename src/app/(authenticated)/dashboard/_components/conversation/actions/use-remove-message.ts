"use client";

import { useCallback } from "react";
import {
  showErrorToast,
  showTrpcErrorToast,
  showUndoToast,
} from "~/components/core/toast-notifications";
import { useConversationActions } from "../store/use-conversation-actions";
import { describeRemoval } from "./describe-removal";

/** Takes one of the user's messages back, with a few seconds to change their mind. */
export function useRemoveMessage() {
  const { unsend, restore } = useConversationActions();

  return useCallback(
    async (id: string, removal: "unsend" | "delete") => {
      const undo = async () => {
        try {
          if (!(await restore(id))) {
            showErrorToast("That message can't be brought back anymore.");
          }
        } catch (error) {
          showTrpcErrorToast(error);
        }
      };

      try {
        const result = await unsend(id);
        showUndoToast({
          message: describeRemoval(removal, result),
          onUndo: () => void undo(),
        });
      } catch (error) {
        showTrpcErrorToast(error);
      }
    },
    [unsend, restore],
  );
}
