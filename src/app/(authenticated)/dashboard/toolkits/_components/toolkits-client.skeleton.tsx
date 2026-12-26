import { Skeleton } from "~/components/ui/skeleton";

export function ToolkitsClientSkeleton() {
  return (
    <ul className="grid @xl:grid-cols-2 @xl:gap-x-10 @4xl:grid-cols-3">
      {Array.from({ length: 12 }, (_, i) => (
        <li
          key={i}
          className="border-border flex min-h-17 items-center gap-3 border-b py-3"
        >
          <Skeleton className="size-10 rounded-lg" />
          <Skeleton className="h-4 w-28" />
          <Skeleton className="ml-auto h-9 w-20" />
        </li>
      ))}
    </ul>
  );
}
