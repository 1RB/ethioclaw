import { Skeleton } from "~/components/ui/skeleton";
import { PageFrame } from "../_components/shell/page-frame";
import { ToolkitsClientSkeleton } from "./_components/toolkits-client.skeleton";

export default function Loading() {
  return (
    <PageFrame
      title="Apps"
      description="Connect the apps you want your assistant to work with."
    >
      <div className="flex flex-col gap-3 py-3 @xl:flex-row @xl:justify-between">
        <Skeleton className="h-12.5 w-40 pointer-fine:h-9" />
        <Skeleton className="h-11 w-full @xl:w-72 pointer-fine:h-9" />
      </div>
      <ToolkitsClientSkeleton />
    </PageFrame>
  );
}
