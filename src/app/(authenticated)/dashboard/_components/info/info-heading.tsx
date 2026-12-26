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
    <div className="flex flex-col items-center text-center">
      <span className="bg-bubble-them text-foreground flex size-18 items-center justify-center rounded-full">
        <AgentMark size={34} />
      </span>
      <h1 className="text-page-title mt-3 max-w-full break-words">{name}</h1>
      <p className="text-muted-foreground text-row mt-0.5">AI assistant</p>
      <NextRun {...nextRun} />
      <QuickActions />
    </div>
  );
}
