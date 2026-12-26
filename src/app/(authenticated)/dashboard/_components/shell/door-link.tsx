import Link from "next/link";
import { ChevronRight } from "lucide-react";

interface DoorLinkProps {
  href: string;
  children: React.ReactNode;
}

/** A line of a door that leads to a page behind it. */
export function DoorLink({ href, children }: DoorLinkProps) {
  return (
    <Link
      href={href}
      className="text-row focus-visible:ring-ring rounded-control flex min-h-13 items-center gap-3 py-2 outline-none focus-visible:ring-2"
    >
      <span className="min-w-0 flex-1">{children}</span>
      <ChevronRight
        aria-hidden
        className="text-muted-foreground size-4 shrink-0"
      />
    </Link>
  );
}
