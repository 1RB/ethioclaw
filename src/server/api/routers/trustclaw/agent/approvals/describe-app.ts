import { z } from "zod";
import { splitSlug } from "./split-slug";

export const appRef = z.object({
  name: z.string(),
  /** A path under /images/logos, or null to show a plain icon. */
  logo: z.string().nullable(),
});
export type AppRef = z.infer<typeof appRef>;

/** The toolkits we ship a logo for, by the start of their slugs. */
const WITH_LOGO: Record<string, string> = {
  airtable: "Airtable",
  asana: "Asana",
  discord: "Discord",
  dropbox: "Dropbox",
  figma: "Figma",
  github: "GitHub",
  gmail: "Gmail",
  googlecalendar: "Google Calendar",
  googledocs: "Google Docs",
  googledrive: "Google Drive",
  googlesheets: "Google Sheets",
  hubspot: "HubSpot",
  jira: "Jira",
  linear: "Linear",
  notion: "Notion",
  reddit: "Reddit",
  slack: "Slack",
  stripe: "Stripe",
  supabase: "Supabase",
  telegram: "Telegram",
  todoist: "Todoist",
  trello: "Trello",
  whatsapp: "WhatsApp",
};

const WITHOUT_LOGO: Record<string, string> = {
  bitbucket: "Bitbucket",
  calendly: "Calendly",
  clickup: "ClickUp",
  composio: "Connected apps",
  discordbot: "Discord",
  gitlab: "GitLab",
  google_analytics: "Google Analytics",
  google_maps: "Google Maps",
  googlemeet: "Google Meet",
  googleslides: "Google Slides",
  googletasks: "Google Tasks",
  linkedin: "LinkedIn",
  microsoft_teams: "Microsoft Teams",
  one_drive: "OneDrive",
  outlook: "Outlook",
  salesforce: "Salesforce",
  share_point: "SharePoint",
  slackbot: "Slack",
  spotify: "Spotify",
  twitter: "X",
  youtube: "YouTube",
  zendesk: "Zendesk",
  zoom: "Zoom",
};

function describeToolkit(slug: string): AppRef {
  // Composio's own search. It needs no account.
  if (/^COMPOSIO_SEARCH_(?!TOOLS$)/i.test(slug))
    return { name: "Web", logo: null };
  const { toolkit, isCode } = splitSlug(slug);
  if (isCode) return { name: "Code sandbox", logo: null };

  const known = Object.hasOwn(WITH_LOGO, toolkit) && WITH_LOGO[toolkit];
  if (known) return { name: known, logo: `/images/logos/${toolkit}.svg` };

  const other = Object.hasOwn(WITHOUT_LOGO, toolkit) && WITHOUT_LOGO[toolkit];
  if (other) return { name: other, logo: null };

  const words = toolkit.replaceAll("_", " ");
  return {
    name: words.charAt(0).toUpperCase() + words.slice(1) || "App",
    logo: null,
  };
}

/** The app a call goes to. It comes from the slugs, never from the model. */
export function describeApp(slugs: string[]): AppRef {
  const apps = new Map(
    slugs.map(describeToolkit).map((app) => [app.name, app] as const),
  );
  const [first, second] = [...apps.values()];
  if (!first) return { name: "App", logo: null };
  if (!second) return first;
  return {
    name:
      apps.size === 2
        ? `${first.name} and ${second.name}`
        : `${apps.size} apps`,
    logo: null,
  };
}
