import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { PAGES, SETTINGS_PAGE } from "../shell/destinations";
import { GroupedList } from "../shell/grouped-list";

export function InfoLinks() {
  return (
    <nav aria-label="Everything else">
      <GroupedList>
        {[...PAGES, SETTINGS_PAGE].map(({ href, label, icon: Icon }) => (
          <li key={href}>
            <Link
              href={href}
              className="text-row hover:bg-accent active:bg-accent focus-visible:ring-ring flex min-h-13 items-center gap-3 px-4 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset"
            >
              <Icon
                aria-hidden
                className="text-muted-foreground size-5 shrink-0"
              />
              <span className="flex-1">{label}</span>
              <ChevronRight
                aria-hidden
                className="text-muted-foreground size-4 shrink-0"
              />
            </Link>
          </li>
        ))}
      </GroupedList>
    </nav>
  );
}
