"use client";

import { useQueryClient } from "@tanstack/react-query";
import { getMutationKey } from "@trpc/react-query";
import { trpc } from "~/clients/trpc";
import type { RouterInputs, RouterOutputs } from "~/clients/trpc";
import {
  showInfoToast,
  trpcToastOnError,
} from "~/components/core/toast-notifications";

type Panel = RouterOutputs["assistant"]["listPanels"][number];
type Update = RouterInputs["assistant"]["updatePanel"];

function applyUpdate(panel: Panel, { pinned, check }: Update): Panel {
  return {
    ...panel,
    pinned: pinned ?? panel.pinned,
    blocks: check
      ? panel.blocks.map((block, blockIndex) =>
          block.type === "checklist" && blockIndex === check.block
            ? {
                ...block,
                items: block.items.map((item, itemIndex) =>
                  itemIndex === check.item && item.text === check.text
                    ? { ...item, done: check.done }
                    : item,
                ),
              }
            : block,
        )
      : panel.blocks,
  };
}

/** The opposite change, so a failure undoes only itself. */
function invertUpdate({ id, pinned, check }: Update): Update {
  return {
    id,
    pinned: pinned === undefined ? undefined : !pinned,
    check: check && { ...check, done: !check.done },
  };
}

export function useUpdatePanel(panelId: string) {
  const utils = trpc.useUtils();
  const queryClient = useQueryClient();
  const mutationKey = getMutationKey(trpc.assistant.updatePanel);

  const patch = (update: Update) =>
    utils.assistant.listPanels.setData(undefined, (panels) =>
      panels
        ?.map((panel) =>
          panel.id === update.id ? applyUpdate(panel, update) : panel,
        )
        .sort((a, b) => Number(b.pinned) - Number(a.pinned)),
    );

  return trpc.assistant.updatePanel.useMutation({
    // One request at a time per panel, so quick taps are saved in order.
    scope: { id: `panel-${panelId}` },
    onMutate: async (update) => {
      await utils.assistant.listPanels.cancel();
      patch(update);
    },
    onError: (error, update) => {
      patch(invertUpdate(update));
      if (error.data?.code === "CONFLICT") {
        showInfoToast("This panel just changed. Try that again.");
      } else {
        trpcToastOnError(error);
      }
    },
    onSettled: () => {
      if (queryClient.isMutating({ mutationKey }) === 1) {
        void utils.assistant.listPanels.invalidate();
      }
    },
  });
}
