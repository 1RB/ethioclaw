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
        {/* One column with the panels second, or two with them at the side */}
        <div className="flex flex-col gap-7 *:empty:hidden @3xl:flex-row @3xl:gap-12">
          <div className="contents *:empty:hidden @3xl:flex @3xl:max-w-2xl @3xl:min-w-0 @3xl:flex-1 @3xl:flex-col @3xl:gap-7">
            <div>
              <Waiting />
            </div>
            {data ? (
              <>
                <div className="order-2">
                  <ToDoList suggestions={data.suggestions} />
                </div>
                <div className="order-3">
                  <Brief
                    brief={data.brief}
                    briefScheduled={data.briefScheduled}
                    now={now}
                    timezone={timezone}
                  />
                </div>
              </>
            ) : (
              <div className="order-2">
                <SectionError
                  message="Your brief and to-dos couldn't be loaded."
                  onRetry={() => void refetch()}
                />
              </div>
            )}
          </div>
          <div className="order-1 @3xl:min-w-0 @3xl:flex-1">
            <PinnedPanels now={now} />
          </div>
        </div>
        {/* Wide screens have these in the sidebar */}
        <div className="space-y-7 lg:hidden">
          <InfoLinks />
          <LogOutButton />
        </div>
      </div>
    </PageFrame>
  );
}
