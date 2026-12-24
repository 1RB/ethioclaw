"use client";

import { useQueryClient } from "@tanstack/react-query";
import { getMutationKey } from "@trpc/react-query";
import { trpc } from "~/clients/trpc";
import { trpcToastOnError } from "~/components/core/toast-notifications";

/** Takes a to-do off the list at once and puts it back if saving fails. */
export function useResolveSuggestion() {
  const utils = trpc.useUtils();
  const queryClient = useQueryClient();
  const mutationKey = getMutationKey(trpc.assistant.resolveSuggestion);

  return trpc.assistant.resolveSuggestion.useMutation({
    onMutate: async ({ id }) => {
      await utils.assistant.getHome.cancel();
      const removed = utils.assistant.getHome
        .getData()
        ?.suggestions.find((s) => s.id === id);
      utils.assistant.getHome.setData(
        undefined,
        (home) =>
          home && {
            ...home,
            suggestions: home.suggestions.filter((s) => s.id !== id),
          },
      );
      return { removed };
    },
    onError: (error, _input, context) => {
      trpcToastOnError(error);
      const removed = context?.removed;
      if (!removed) return;
      utils.assistant.getHome.setData(
        undefined,
        (home) =>
          home && {
            ...home,
            suggestions: [
              ...home.suggestions.filter((s) => s.id !== removed.id),
              removed,
            ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()),
          },
      );
    },
    onSettled: () => {
      // Only the last of several quick taps refetches, so an earlier response
      // can't bring back a to-do that is still being resolved.
      if (queryClient.isMutating({ mutationKey }) === 1) {
        void utils.assistant.getHome.invalidate();
      }
    },
  });
}
