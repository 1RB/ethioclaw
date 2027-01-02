import {
  Bell,
  Blocks,
  Brain,
  CircleUserRound,
  Clock,
  Gauge,
  Globe,
  KeyRound,
  PenLine,
  Send,
  ShieldCheck,
  SunMoon,
  Users,
  type LucideIcon,
} from "lucide-react";
import { z } from "zod";
import { SETTINGS_PATH } from "../../_components/shell/screens";

export const settingsSection = z.enum([
  "assistant",
  "permissions",
  "telegram",
  "websites",
  "notifications",
  "appearance",
  "time-zone",
  "usage",
  "api-key",
  "account",
]);
export type SettingsSectionName = z.infer<typeof settingsSection>;

/** Pages with an address of their own, from before there were sections. */
type OtherPage = "memory" | "crew" | "toolkits";
export type SettingsPageId = SettingsSectionName | OtherPage;

export interface SettingsPageInfo {
  id: SettingsPageId;
  path: string;
  /** What people look for, in the word they would use. */
  label: string;
  icon: LucideIcon;
}

const section = (
  id: SettingsSectionName,
  label: string,
  icon: LucideIcon,
): SettingsPageInfo => ({ id, path: `${SETTINGS_PATH}/${id}`, label, icon });

const page = (
  id: OtherPage,
  label: string,
  icon: LucideIcon,
): SettingsPageInfo => ({ id, path: `/dashboard/${id}`, label, icon });

/** Everything that can be set, in the order of the list. */
export const SETTINGS_GROUPS = [
  {
    title: "Assistant",
    pages: [
      section("assistant", "Name and style", PenLine),
      section("permissions", "Permissions", ShieldCheck),
      page("memory", "Memory", Brain),
      page("crew", "Crew", Users),
    ],
  },
  {
    title: "Connections",
    pages: [
      page("toolkits", "Apps", Blocks),
      section("telegram", "Telegram", Send),
      section("websites", "Sites and passwords", Globe),
    ],
  },
  {
    title: "General",
    pages: [
      section("notifications", "Notifications", Bell),
      section("appearance", "Appearance", SunMoon),
      section("time-zone", "Time zone", Clock),
      section("usage", "Model and usage", Gauge),
      section("api-key", "API key", KeyRound),
      section("account", "Account", CircleUserRound),
    ],
  },
] as const;

export const SECTION_TEXTS: Record<
  SettingsSectionName,
  { title: string; description: string }
> = {
  assistant: {
    title: "Name and style",
    description: "What your assistant is called and how it writes to you.",
  },
  permissions: {
    title: "Permissions",
    description: "What your assistant may do without asking you.",
  },
  telegram: {
    title: "Telegram",
    description:
      "Message your assistant from Telegram. It's the same conversation as here.",
  },
  websites: {
    title: "Sites and passwords",
    description:
      "Where your assistant can sign in with its own browser. Passwords are encrypted, and it never sees them.",
  },
  notifications: {
    title: "Notifications",
    description:
      "When a reply is ready or something needs your approval, and the app is closed.",
  },
  appearance: {
    title: "Appearance",
    description: "Saved on this device only.",
  },
  "time-zone": {
    title: "Time zone",
    description:
      "Used when you say things like “tomorrow at 9”. Tasks you've already scheduled keep the time zone they were created with.",
  },
  usage: {
    title: "Model and usage",
    description: "How much of today is left, and which AI model answers you.",
  },
  "api-key": {
    title: "API key",
    description:
      "With a Claude API key of your own, you can go on after today's limit.",
  },
  account: {
    title: "Account",
    description: "Log out, or delete your assistant.",
  },
};

/** What the window of wide screens shows beside the list until something is picked. */
export const DEFAULT_SECTION: SettingsSectionName = "assistant";
/** Where the card of the day's limit leads. */
export const API_KEY_PATH = `${SETTINGS_PATH}/api-key`;
export const DEFAULT_SETTINGS_PATH = `${SETTINGS_PATH}/${DEFAULT_SECTION}`;
