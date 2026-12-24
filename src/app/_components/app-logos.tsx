import { LogoImage } from "~/components/core/logo-image";

const APPS = [
  { slug: "gmail", name: "Gmail" },
  { slug: "googlecalendar", name: "Google Calendar" },
  { slug: "googledrive", name: "Google Drive" },
  { slug: "slack", name: "Slack" },
  { slug: "notion", name: "Notion" },
  { slug: "github", name: "GitHub" },
  { slug: "linear", name: "Linear" },
  { slug: "todoist", name: "Todoist" },
] as const;

export function AppLogos() {
  return (
    <span className="mt-5 flex flex-wrap items-center gap-5">
      {APPS.map(({ slug, name }) => (
        <LogoImage
          key={slug}
          slug={slug}
          alt={name}
          width={22}
          height={22}
          className="size-[22px]"
          loading="lazy"
        />
      ))}
    </span>
  );
}
