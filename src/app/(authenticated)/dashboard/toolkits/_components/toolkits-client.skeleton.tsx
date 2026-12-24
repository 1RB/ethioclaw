import { Skeleton } from "~/components/ui/skeleton";

export function ToolkitsClientSkeleton() {
  return (
    <ul className="grid sm:grid-cols-2 sm:gap-x-10">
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
