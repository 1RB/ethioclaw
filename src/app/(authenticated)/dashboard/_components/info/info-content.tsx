"use client";

import moment from "moment";
import { trpc } from "~/clients/trpc";
import { TimezoneOffer } from "../../settings/_components/timezone-offer";
import { LogOutButton } from "../shell/log-out-button";
import { PageFrame } from "../shell/page-frame";
import { Brief } from "./brief";
import { InfoHeading } from "./info-heading";
import { InfoLinks } from "./info-links";
import { InfoSkeleton } from "./info.skeleton";
import { PinnedPanels } from "./pinned-panels";
import { SectionError } from "./section-error";
import { ToDoList } from "./to-do-list";
import { useClock } from "./use-clock";
import { useDisplayTimezone } from "./use-display-timezone";
import { useInfoSync } from "./use-info-sync";
import { Waiting } from "./waiting";

export function InfoContent({ dailyCheck }: { dailyCheck: string | null }) {
  const { data, isLoading, refetch } = trpc.assistant.getOverview.useQuery(
    undefined,
    { refetchOnWindowFocus: "always", refetchInterval: 60_000 },
  );
  const now = useClock(moment().valueOf());
  const timezone = useDisplayTimezone(data?.timezone ?? "UTC");
  useInfoSync();

  if (isLoading) return <InfoSkeleton />;

  const name = data?.assistantName ?? "Your assistant";

  return (
    <PageFrame
      title={name}
      heading={
        <InfoHeading
          name={name}
          nextJob={data?.nextJob ?? null}
          dailyCheck={dailyCheck}
          now={now}
          timezone={timezone}
        />
      }
    >
      <div className="space-y-7">
        {data && (
          <div className="empty:hidden">
            <TimezoneOffer savedTimezone={data.timezone} />
          </div>
        )}
        <Waiting />
        <PinnedPanels now={now} />
        {data ? (
          <>
            <ToDoList suggestions={data.suggestions} />
            <Brief
              brief={data.brief}
              briefScheduled={data.briefScheduled}
              now={now}
              timezone={timezone}
            />
          </>
        ) : (
          <SectionError
            message="Your brief and to-dos couldn't be loaded."
            onRetry={() => void refetch()}
          />
        )}
        {/* Wide screens have these in the sidebar */}
        <div className="space-y-7 lg:hidden">
          <InfoLinks />
          <LogOutButton />
        </div>
      </div>
    </PageFrame>
  );
}
