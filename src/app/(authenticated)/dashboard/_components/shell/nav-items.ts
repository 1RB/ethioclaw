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

export const PRIMARY_NAV = [
  { href: "/dashboard", label: "Home", icon: Home },
  { href: "/dashboard/chat", label: "Chat", icon: MessageCircle },
  { href: "/dashboard/activity", label: "Activity", icon: Activity },
] as const;

export const SECONDARY_NAV = [
  { href: "/dashboard/automations", label: "Automations", icon: CalendarClock },
  { href: "/dashboard/memory", label: "Memory", icon: Brain },
  { href: "/dashboard/crew", label: "Crew", icon: Users },
  { href: "/dashboard/toolkits", label: "Apps", icon: Blocks },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
] as const;

export function isActivePath(pathname: string, href: string): boolean {
  return href === "/dashboard" ? pathname === href : pathname.startsWith(href);
}
