import { PageFrame } from "../_components/shell/page-frame";
import { CrewListSkeleton } from "./_components/crew-list.skeleton";

export default function Loading() {
  return (
    <PageFrame
      title="Crew"
      description="Specialists your assistant can hand work to. Give one a task here, or mention them with @ in the conversation."
    >
      <CrewListSkeleton />
    </PageFrame>
  );
}
