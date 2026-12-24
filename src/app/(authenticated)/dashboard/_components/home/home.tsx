"use client";

import { trpc } from "~/clients/trpc";
import { TimezoneOffer } from "../../settings/_components/timezone-offer";
import { PageFrame } from "../shell/page-frame";
import { Approvals } from "./approvals";
import { AskBox } from "./ask-box";
import { Brief } from "../info/brief";
import { formatToday, getGreeting } from "./greeting";
import { HomeSkeleton } from "./home.skeleton";
import { NextRun } from "../info/next-run";
import { Panels } from "../panel/panels";
import { SectionError } from "../info/section-error";
import { ToDoList } from "../info/to-do-list";
import { useClock } from "../info/use-clock";
import { useDisplayTimezone } from "../info/use-display-timezone";

// "always" on mount too: coming back from chat has to show what was made there.
const FRESH = { refetchOnMount: "always", refetchOnWindowFocus: "always" } as const;

/** `initialNow` is the server's time, in epoch milliseconds. */
export function Home({ initialNow }: { initialNow: number }) {
  const home = trpc.assistant.getHome.useQuery(undefined, {
    ...FRESH,
    refetchInterval: 60_000,
  });
  const approvals = trpc.assistant.listApprovals.useQuery(undefined, {
    ...FRESH,
    refetchInterval: 30_000,
  });
  const now = useClock(initialNow);
  const timezone = useDisplayTimezone(home.data?.timezone ?? "UTC");

  if (home.isLoading || approvals.isLoading) return <HomeSkeleton />;

  const { data } = home;

  return (
    <PageFrame
      title={getGreeting(now, timezone, data?.userName ?? "")}
      description={formatToday(now, timezone)}
    >
      <div className="space-y-12">
        <AskBox assistantName={data?.assistantName ?? "your assistant"} />
        {data && <TimezoneOffer savedTimezone={data.timezone} />}
        {approvals.data ? (
          <Approvals pending={approvals.data} />
        ) : (
          <SectionError
            message="Requests waiting for your OK couldn't be loaded."
            onRetry={() => void approvals.refetch()}
          />
        )}
        {data ? (
          <>
            <Brief
              brief={data.brief}
              briefScheduled={data.briefScheduled}
              now={now}
              timezone={timezone}
            />
            <ToDoList suggestions={data.suggestions} />
          </>
        ) : (
          <SectionError
            message="Your brief and to-dos couldn't be loaded."
            onRetry={() => void home.refetch()}
          />
        )}
        <Panels now={now} />
        {data && <NextRun nextJob={data.nextJob} now={now} timezone={timezone} />}
      </div>
    </PageFrame>
  );
}
