import Link from "next/link";
import { Wordmark } from "~/components/cat/wordmark";
import { cn } from "~/lib/utils";

interface SiteBrandProps {
  size?: "sm" | "md";
  logoLink?: string;
  className?: string;
}

const HEIGHTS = { sm: "h-5", md: "h-6" } as const;

/** The name as it is drawn, on the pages around the app. */
export function SiteBrand({
  size = "md",
  logoLink,
  className,
}: SiteBrandProps) {
  const classes = cn("inline-flex items-center", className);
  const wordmark = <Wordmark className={HEIGHTS[size]} />;

  return logoLink ? (
    <Link
      href={logoLink}
      className={cn(
        classes,
        "focus-visible:ring-ring rounded-md outline-none focus-visible:ring-2 focus-visible:ring-offset-4",
      )}
    >
      {wordmark}
    </Link>
  ) : (
    <div className={classes}>{wordmark}</div>
  );
}
