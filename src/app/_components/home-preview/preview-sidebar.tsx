import {
  Activity,
  Blocks,
  Brain,
  CalendarClock,
  Home,
  MessageCircle,
  Settings,
  Users,
} from "lucide-react";
import { EthioClawBrand } from "~/app/_components/ethioclaw-brand";
import { cn } from "~/lib/utils";

const ITEMS = [
  { label: "Home", icon: Home, active: true },
  { label: "Chat", icon: MessageCircle },
  { label: "Activity", icon: Activity },
  { label: "Automations", icon: CalendarClock, gap: true },
  { label: "Memory", icon: Brain },
  { label: "Crew", icon: Users },
  { label: "Apps", icon: Blocks },
  { label: "Settings", icon: Settings },
];

export function PreviewSidebar() {
  return (
    <div className="border-border bg-sidebar hidden w-52 shrink-0 flex-col gap-0.5 border-r p-3 lg:flex">
      <EthioClawBrand size="sm" className="px-3 pt-3 pb-5" />
      {ITEMS.map(({ label, icon: Icon, active, gap }) => (
        <div
          key={label}
          className={cn(
            "flex h-9 items-center gap-3 rounded-lg px-3 text-sm",
            active
              ? "bg-accent text-foreground font-medium"
              : "text-muted-foreground",
            gap && "mt-5",
          )}
        >
          <Icon className="size-4" />
          <span className="flex-1">{label}</span>
          {active && (
            <span className="bg-signal text-signal-foreground flex size-5 items-center justify-center rounded-full text-xs font-medium">
              1
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
