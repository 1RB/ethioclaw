import { DisplayHeading } from "./display-heading";
import { WideContainer } from "./wide-container";

const SECTIONS = [
  {
    title: "Today",
    items: [
      "10:00 Standup",
      "15:30 Dentist",
      "16:00 Design review, moved from 14:00",
    ],
  },
  {
    title: "Inbox",
    items: ["Sara needs a yes or no on Friday", "Invoice 2041 is due tomorrow"],
  },
] as const;

/** Always the app's dark theme. On a dark page it only changes its ground. */
export function BriefSection() {
  return (
    <section
      id="brief"
      data-bar="dark"
      className="dark bg-background text-foreground [html.dark_&]:bg-muted scroll-mt-16 overflow-hidden pt-20 md:pt-32"
    >
      <WideContainer>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-16">
          <DisplayHeading className="lg:max-w-[7.5em]">
            One card for the whole day
          </DisplayHeading>
          <p className="text-muted-foreground max-w-[24rem] text-lg leading-relaxed md:text-xl md:leading-relaxed">
            Your calendar, messages and tasks, with what needs you at the top.
            Ask for it, or have it sent once a day.
          </p>
        </div>
        <figure className="mt-12 md:mt-16 md:ml-[16%]">
          <figcaption className="text-muted-foreground mb-3 text-sm">
            Sample brief
          </figcaption>
          <div className="border-border bg-card [html.dark_&]:bg-background -mr-5 rounded-tl-[1.25em] border-t border-l px-[1em] pt-[1.1em] pb-[1.4em] text-[clamp(1.125rem,0.7rem+1.6vw,2.5rem)] md:-mr-[50vw] md:px-[1.3em] md:pt-[1.4em] md:pr-[50vw]">
            <h3 className="max-w-[19em] text-[1.25em] leading-[1.2] tracking-[-0.025em] text-pretty">
              Your design review moved to 16:00, which clashes with the dentist.
            </h3>
            <div className="divide-border border-border mt-[1.1em] divide-y border-t">
              {SECTIONS.map(({ title, items }) => (
                <div
                  key={title}
                  className="grid gap-x-[2em] gap-y-1 py-[0.9em] leading-[1.4] last:pb-0 sm:grid-cols-[6em_1fr]"
                >
                  <h4 className="text-muted-foreground leading-[inherit] font-normal tracking-normal">
                    {title}
                  </h4>
                  <ul className="space-y-[0.35em]">
                    {items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </figure>
      </WideContainer>
    </section>
  );
}
