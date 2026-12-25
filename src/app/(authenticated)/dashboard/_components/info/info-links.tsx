import Link from "next/link";
import {
  Activity,
  Blocks,
  Brain,
  CalendarClock,
  ChevronRight,
  LayoutGrid,
  Settings,
  Users,
} from "lucide-react";
import { GroupedList } from "../shell/grouped-list";

const LINKS = [
  { href: "/dashboard/info/panels", label: "Panels", icon: LayoutGrid },
  { href: "/dashboard/activity", label: "Activity", icon: Activity },
  { href: "/dashboard/automations", label: "Automations", icon: CalendarClock },
  { href: "/dashboard/memory", label: "Memory", icon: Brain },
  { href: "/dashboard/crew", label: "Crew", icon: Users },
  { href: "/dashboard/toolkits", label: "Apps", icon: Blocks },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
] as const;

export function InfoLinks() {
  return (
    <nav aria-label="Everything else">
      <GroupedList>
        {LINKS.map(({ href, label, icon: Icon }) => (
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
