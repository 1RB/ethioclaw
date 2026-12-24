import { Skeleton } from "~/components/ui/skeleton";
import { PageFrame } from "../_components/shell/page-frame";
import { ToolkitsClientSkeleton } from "./_components/toolkits-client.skeleton";

export default function Loading() {
  return (
    <PageFrame
      title="Apps"
      description="Connect the apps you want your assistant to work with."
    >
      <div className="flex flex-col gap-3 py-3 sm:flex-row sm:justify-between">
        <Skeleton className="h-11 w-40 sm:h-9" />
        <Skeleton className="h-11 w-full sm:h-9 sm:w-72" />
      </div>
      <ToolkitsClientSkeleton />
    </PageFrame>
  );
}
