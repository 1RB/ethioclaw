import moment from "moment";
import { trpc, type RouterOutputs } from "~/clients/trpc";

type TodayUsage = RouterOutputs["trustclaw"]["getTodayUsage"];

export interface ReachedLimit extends TodayUsage {
  reached: NonNullable<TodayUsage["reached"]>;
}

/** So that a clock that runs ahead doesn't ask without a pause. */
const MIN_WAIT_MS = 15_000;
const LATE_MS = 1_000;
/** For a clock that is behind, and since "tomorrow" turns into "today". */
const MAX_WAIT_MS = 5 * 60_000;

/** The day's limit once it is reached, and null again as soon as it starts anew. */
export function useDailyLimit(): ReachedLimit | null {
  const { data } = trpc.trustclaw.getTodayUsage.useQuery(undefined, {
    refetchInterval: ({ state }) =>
      // A key of their own hides the limit, but it isn't used for longer either
      state.data?.reached || state.data?.ownKeyReason
        ? Math.min(
            Math.max(
              moment(state.data.startsAgainAt).diff(moment()) + LATE_MS,
              MIN_WAIT_MS,
            ),
            MAX_WAIT_MS,
          )
        : false,
  });
  return data?.reached ? { ...data, reached: data.reached } : null;
}
