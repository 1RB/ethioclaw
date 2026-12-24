import { useId } from "react";

interface HomeSectionProps {
  title: string;
  description?: string;
  count?: number;
  action?: React.ReactNode;
  children?: React.ReactNode;
}

export function HomeSection({
  title,
  description,
  count,
  action,
  children,
}: HomeSectionProps) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h2 id={headingId} className="text-base">
            {title}
            {count !== undefined && (
              <span className="text-muted-foreground ml-2 font-normal tabular-nums">
                {count}
              </span>
            )}
          </h2>
          {description && (
            <p className="text-muted-foreground mt-1.5 text-sm">
              {description}
            </p>
          )}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
