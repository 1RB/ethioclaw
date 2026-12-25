import { Skeleton } from "~/components/ui/skeleton";
import { cn } from "~/lib/utils";

const BUBBLES = [
  { width: "w-3/5", height: "h-10", isMine: false },
  { width: "w-4/5", height: "h-24", isMine: false },
  { width: "w-2/5", height: "h-10", isMine: true },
  { width: "w-3/4", height: "h-16", isMine: false },
  { width: "w-1/2", height: "h-10", isMine: true },
];

export function ThreadSkeleton() {
  return (
    <div role="status" aria-label="Loading messages" className="space-y-3 pt-3">
      {BUBBLES.map(({ width, height, isMine }, i) => (
        <Skeleton
          key={i}
          className={cn(
            "rounded-bubble max-w-96",
            width,
            height,
            isMine && "ml-auto",
          )}
        />
      ))}
    </div>
  );
}
