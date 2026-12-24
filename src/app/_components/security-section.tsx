const POINTS = [
  {
    title: "Your app passwords stay with the app",
    description:
      "Most apps connect through OAuth, handled by Composio. You sign in on the app's own page, so EthioClaw doesn't receive that password.",
  },
  {
    title: "What you approve is what runs",
    description:
      "The card shows the full request. That stored request is what gets executed, and it expires after 72 hours if you don't answer.",
  },
  {
    title: "If it isn't sure, it asks",
    description:
      "Only actions recognised as read-only skip approval. Unknown actions, and any code it wants to run, are held for you.",
  },
  {
    title: "Code runs in a remote sandbox",
    description:
      "When a task needs code, it runs in a separate Composio environment, not on your device.",
  },
  {
    title: "You can remove your data",
    description:
      "Delete single memories at any time. Deleting your assistant in Settings also removes its conversations, memories and schedules.",
  },
  {
    title: "It can still be wrong",
    description:
      "EthioClaw is built on AI models, which make mistakes. Read each request before you approve it, above all when it pays or deletes.",
  },
] as const;

export function SecuritySection() {
  return (
    <section
      id="security"
      className="border-border bg-muted scroll-mt-16 border-t"
    >
      <div className="mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-28">
        <h2 className="text-3xl md:text-4xl">Security</h2>
        <p className="text-muted-foreground mt-4 max-w-2xl leading-relaxed">
          Giving an assistant access to your accounts is a real decision. This
          is how access is limited.
        </p>
        <dl className="mt-12 grid gap-x-16 gap-y-10 md:grid-cols-2">
          {POINTS.map(({ title, description }) => (
            <div key={title}>
              <dt className="font-semibold">{title}</dt>
              <dd className="text-muted-foreground mt-2 leading-relaxed">
                {description}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
