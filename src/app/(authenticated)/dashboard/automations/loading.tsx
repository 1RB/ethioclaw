import { PageFrame } from "../_components/shell/page-frame";
import { AutomationsSkeleton } from "./_components/automations.skeleton";

export default function Loading() {
  return (
    <PageFrame
      title="Automations"
      description="Work your assistant does on a schedule, without being asked."
    >
      <AutomationsSkeleton />
    </PageFrame>
  );
}
