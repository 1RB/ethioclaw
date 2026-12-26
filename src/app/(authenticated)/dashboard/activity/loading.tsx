import { PageFrame } from "../_components/shell/page-frame";
import { ActivityListSkeleton } from "./_components/activity-list.skeleton";

export default function Loading() {
  return (
    <PageFrame
      title="Everything it did"
      description="What your assistant has done, and how it went."
    >
      <ActivityListSkeleton />
    </PageFrame>
  );
}
