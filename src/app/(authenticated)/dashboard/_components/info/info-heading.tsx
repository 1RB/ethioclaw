import { AgentMark } from "~/components/core/agent-mark";
import type { RouterOutputs } from "~/clients/trpc";
import { NextRun } from "./next-run";
import { QuickActions } from "./quick-actions";

interface InfoHeadingProps {
  name: string;
  nextJob: RouterOutputs["assistant"]["getOverview"]["nextJob"];
  dailyCheck: string | null;
  now: number;
  timezone: string;
}

export function InfoHeading({ name, ...nextRun }: InfoHeadingProps) {
  return (
    <div className="flex flex-col items-center text-center @3xl:flex-row @3xl:gap-5 @3xl:text-left">
      <span className="bg-bubble-them text-foreground flex size-18 shrink-0 items-center justify-center rounded-full">
        <AgentMark size={34} />
      </span>
      <div className="flex max-w-full min-w-0 flex-col items-center @3xl:flex-1 @3xl:items-start">
        <h1 className="text-page-title mt-3 max-w-full break-words @3xl:mt-0">
          {name}
        </h1>
        <p className="text-muted-foreground text-row mt-0.5">AI assistant</p>
        <NextRun {...nextRun} />
      </div>
      <QuickActions />
    </div>
  );
}
