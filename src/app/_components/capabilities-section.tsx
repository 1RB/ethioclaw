import { AppLogos } from "./app-logos";

const CAPABILITIES = [
  {
    title: "Approvals",
    description:
      "Anything that sends, changes, deletes, books or pays through a connected app is held on a card until you decide. You can edit the text first. This is on by default, and you can turn it off in Settings.",
  },
  {
    title: "Daily brief",
    description:
      "A short summary of your calendar, messages and tasks, on request or on a daily schedule. Items that need you come with a button to act on them.",
  },
  {
    title: "Panels",
    description:
      "Ask for a tracker, checklist, table or chart and it appears in the conversation. Tick items there, and it updates when you ask.",
  },
  {
    title: "Scheduled work",
    description:
      "Describe a recurring task once. It runs without the browser open, and you can pause or delete it.",
  },
  {
    title: "Memory",
    description:
      "It keeps preferences and facts between conversations. You can read, add and delete what it has stored.",
  },
  {
    title: "Crew",
    description:
      "Set up specialists with their own role and instructions. The assistant hands them suitable work, under the same approval rules.",
  },
  {
    title: "Telegram",
    description:
      "Link your account to message the same assistant from your phone. Approvals are decided in the web app.",
  },
  {
    title: "Voice",
    description:
      "Dictate a message, or talk and hear the reply read aloud, in browsers that support speech recognition.",
  },
] as const;

export function CapabilitiesSection() {
  return (
    <section id="capabilities" className="border-border scroll-mt-16 border-t">
      <div className="mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-28">
        <h2 className="text-3xl md:text-4xl">What it does</h2>
        <dl className="mt-10 grid gap-x-16 md:grid-cols-2">
          {CAPABILITIES.map(({ title, description }) => (
            <div key={title} className="border-border border-t py-6">
              <dt className="font-semibold">{title}</dt>
              <dd className="text-muted-foreground mt-2 leading-relaxed">
                {description}
              </dd>
            </div>
          ))}
          <div className="border-border border-t py-6 md:col-span-2">
            <dt className="font-semibold">1000+ apps</dt>
            <dd className="text-muted-foreground mt-2 leading-relaxed">
              Connections run through Composio. Connect an app once, or let the
              assistant ask for it when a task needs it.
              <AppLogos />
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
