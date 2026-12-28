interface SampleDotsProps {
  label: string | null;
}

/** Three dots, and what is being done. */
export function SampleDots({ label }: SampleDotsProps) {
  return (
    <div className="bg-bubble-them text-bubble-them-muted animate-bubble-in flex h-[2.425em] w-fit items-center gap-[0.6em] rounded-[1.25em] px-[0.875em]">
      <span className="sr-only">{label ?? "Working"}</span>
      <span aria-hidden className="flex items-center gap-[0.25em]">
        {[0, 1, 2].map((dot) => (
          <span
            key={dot}
            className="animate-dot size-[0.44em] rounded-full bg-current"
            style={{ animationDelay: `${dot * 160}ms` }}
          />
        ))}
      </span>
      {label && (
        <span
          aria-hidden
          className="transition-opacity duration-150 starting:opacity-0"
        >
          {label}
        </span>
      )}
    </div>
  );
}
