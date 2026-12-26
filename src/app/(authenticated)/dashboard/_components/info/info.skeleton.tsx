import { Skeleton } from "~/components/ui/skeleton";
import { PageFrame } from "../shell/page-frame";

export function InfoSkeleton() {
  return (
    <PageFrame
      title="Info"
      heading={
        <div className="flex flex-col items-center @3xl:flex-row @3xl:gap-5">
          <Skeleton className="size-18 rounded-full" />
          <div className="flex flex-col items-center @3xl:flex-1 @3xl:items-start">
            <Skeleton className="mt-3 h-8 w-36 @3xl:mt-0" />
            <Skeleton className="mt-1.5 h-5 w-24" />
          </div>
          <Skeleton className="rounded-panel mt-5 h-16 w-full max-w-80 @3xl:mt-0 @3xl:w-72" />
        </div>
      }
    >
      <div role="status" aria-label="Loading" className="space-y-6">
        <Skeleton className="rounded-panel h-28" />
        <Skeleton className="rounded-panel h-91" />
      </div>
    </PageFrame>
  );
}
