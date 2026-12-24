import { cn } from "~/lib/utils";

const STEPS = [
  {
    title: "Reads your calendar and finds a free slot",
    detail: "Looking things up doesn't need approval.",
    status: "Automatic",
  },
  {
    title: "Prepares the calendar change and the email to Priya",
    detail: "You see the exact time, recipient and wording.",
    status: "You decide",
  },
  {
    title: "Moves the meeting and sends the email",
    detail: "What you approved is what runs, with your edits in it.",
    status: "After approval",
  },
  {
    title: "Records both in Activity",
    detail: "You can check later what was done and when.",
    status: "Automatic",
  },
] as const;

export function ExampleSection() {
  return (
    <section id="example" className="border-border scroll-mt-16 border-t">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 md:px-8 md:py-28 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
        <div>
          <h2 className="text-3xl md:text-4xl">How a request runs</h2>
          <p className="text-muted-foreground mt-4 leading-relaxed">
            You ask in plain language, in the browser or on Telegram. For
            example:
          </p>
          <p className="bg-secondary mt-6 w-fit rounded-2xl rounded-br-md px-4 py-3">
            Move my 3 pm with Priya to Thursday and let her know.
          </p>
        </div>
        <ol className="divide-border border-border divide-y border-y">
          {STEPS.map(({ title, detail, status }) => (
            <li
              key={title}
              className="flex flex-col gap-1 py-5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
            >
              <div>
                <h3 className="text-base leading-snug">{title}</h3>
                <p className="text-muted-foreground mt-1 text-sm">{detail}</p>
              </div>
              <p
                className={cn(
                  "shrink-0 text-sm",
                  status === "You decide"
                    ? "text-signal font-medium"
                    : "text-muted-foreground",
                )}
              >
                {status}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
