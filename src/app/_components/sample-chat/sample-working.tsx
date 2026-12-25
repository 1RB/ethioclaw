import { CatStatus } from "~/components/cat/cat-status";
import { WorkingStatus } from "~/components/core/working-status";

interface SampleWorkingProps {
  label: string | null;
}

/** As in the app: three dots, until the cat has something to tell. */
export function SampleWorking({ label }: SampleWorkingProps) {
  return (
    <>
      <WorkingStatus label={label ?? "Working"} />
      {label ? (
        <CatStatus
          label={label}
          className="transition-opacity duration-120 starting:opacity-0"
        />
      ) : (
        <div
          aria-hidden
          className="bg-bubble-them text-bubble-them-muted rounded-bubble animate-bubble-in flex h-10 w-fit items-center gap-1 px-3.5"
        >
          {[0, 1, 2].map((dot) => (
            <span
              key={dot}
              className="animate-dot size-[7px] rounded-full bg-current"
              style={{ animationDelay: `${dot * 160}ms` }}
            />
          ))}
        </div>
      )}
    </>
  );
}
