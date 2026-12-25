import { useId } from "react";

interface InfoSectionProps {
  title: string;
  description?: string;
  count?: number;
  action?: React.ReactNode;
  children?: React.ReactNode;
}

export function InfoSection({
  title,
  description,
  count,
  action,
  children,
}: InfoSectionProps) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId}>
      <div className="mb-2 flex min-h-9 items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 id={headingId} className="text-section tracking-normal">
            {title}
            {count !== undefined && (
              <span className="text-muted-foreground ml-1.5 font-normal tabular-nums">
                {count}
              </span>
            )}
          </h2>
          {description && (
            <p className="text-muted-foreground text-detail">{description}</p>
          )}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
