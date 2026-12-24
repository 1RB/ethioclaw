const SECTIONS = [
  {
    title: "Today",
    items: ["10:00 Design review", "15:00 Call with Priya overlaps the school pickup"],
  },
  {
    title: "Inbox",
    items: ["The landlord sent a revised lease with one change"],
  },
] as const;

export function PreviewBrief() {
  return (
    <div>
      <p className="font-semibold">Today&apos;s brief</p>
      <p className="mt-3 text-xl leading-snug font-medium tracking-tight">
        The lease needs your signature by 5 pm.
      </p>
      <div className="divide-border border-border mt-5 divide-y border-t text-sm">
        {SECTIONS.map(({ title, items }) => (
          <div
            key={title}
            className="grid gap-x-6 gap-y-2 py-4 sm:grid-cols-[6rem_1fr]"
          >
            <p className="text-muted-foreground">{title}</p>
            <div className="space-y-2">
              {items.map((item) => (
                <p key={item}>{item}</p>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
