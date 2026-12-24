import { cn } from "~/lib/utils";

interface PageFrameProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

/** Scroll container and heading shared by every screen except chat. */
export function PageFrame({
  title,
  description,
  action,
  className,
  children,
}: PageFrameProps) {
  return (
    <div className="h-full overflow-y-auto">
      <div className={cn("mx-auto w-full max-w-3xl px-4 py-8 md:px-8 md:py-12", className)}>
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl md:text-3xl">{title}</h1>
            {description && (
              <p className="text-muted-foreground mt-2 max-w-prose text-sm">
                {description}
              </p>
            )}
          </div>
          {action}
        </header>
        {children}
      </div>
    </div>
  );
}
