import { Skeleton } from "~/components/ui/skeleton";

export function CrewListSkeleton() {
  return (
    <ul className="border-border *:border-border grid border-t *:border-b @3xl:grid-cols-2 @3xl:gap-x-12">
      {Array.from({ length: 3 }, (_, i) => (
        <li key={i} className="py-5">
          <div className="flex items-start gap-3">
            <Skeleton className="size-8" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-3/5" />
            </div>
          </div>
          <div className="mt-3 @xl:pl-11">
            <Skeleton className="h-11 w-full" />
          </div>
        </li>
      ))}
    </ul>
  );
}
