import {
  Activity,
  Blocks,
  Brain,
  CalendarClock,
  LayoutGrid,
  Settings,
  Users,
} from "lucide-react";

export const SETTINGS_PAGE = {
  href: "/dashboard/settings",
  label: "Settings",
  icon: Settings,
} as const;

/** Every page besides the thread and Info. */
export const PAGES = [
  { href: "/dashboard/info/panels", label: "Panels", icon: LayoutGrid },
  { href: "/dashboard/activity", label: "Activity", icon: Activity },
  { href: "/dashboard/automations", label: "Automations", icon: CalendarClock },
  { href: "/dashboard/memory", label: "Memory", icon: Brain },
  { href: "/dashboard/crew", label: "Crew", icon: Users },
  { href: "/dashboard/toolkits", label: "Apps", icon: Blocks },
] as const;
