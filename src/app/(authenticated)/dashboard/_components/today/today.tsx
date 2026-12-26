"use client";

import moment from "moment";
import { trpc } from "~/clients/trpc";
import { useHydrated } from "~/components/core/use-hydrated";
import { PageFrame } from "../shell/page-frame";
import { MessageButton } from "../shell/message-button";
import { TODAY_PATH } from "../shell/screens";
import { useIsShown } from "../use-is-shown";
import { TodayContent } from "./today-content";
import { TodaySkeleton } from "./today.skeleton";
import { TodayTitle } from "./today-title";
import { useClock } from "./use-clock";
import { useDisplayTimezone } from "./use-display-timezone";

interface TodayProps {
  assistantName: string;
  /** See `getDailyCheck`. */
  dailyCheck: string | null;
}

/** The first door: what happened, what waits and what comes next. */
export function Today({ assistantName, dailyCheck }: TodayProps) {
  const isHydrated = useHydrated();
  const isShown = useIsShown(TODAY_PATH);
  const { data, isLoading, refetch } = trpc.assistant.getOverview.useQuery(
    undefined,
    {
      refetchOnWindowFocus: "always",
      refetchInterval: isShown ? 60_000 : false,
    },
  );
  const now = useClock(moment().valueOf());
  const timezone = useDisplayTimezone(data?.timezone ?? "UTC");
  const isReady = isHydrated && !isLoading;

  return (
    <PageFrame
      isDoor
      title="Today"
      heading={
        isReady ? (
          <TodayTitle
            brief={data?.brief ?? null}
            now={now}
            timezone={timezone}
          />
        ) : undefined
      }
      footer={<MessageButton assistantName={assistantName} />}
    >
      {isReady ? (
        <TodayContent
          overview={data ?? null}
          onRetry={() => void refetch()}
          dailyCheck={dailyCheck}
          now={now}
          timezone={timezone}
        />
      ) : (
        <TodaySkeleton />
      )}
    </PageFrame>
  );
}
