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

export function BriefSection() {
  return (
    <section id="brief" className="scroll-mt-32 pb-20 md:pb-32">
      <WideContainer className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] lg:items-center lg:gap-20">
        <div>
          <DisplayHeading>One card for the whole day</DisplayHeading>
          <p className="text-muted-foreground mt-6 max-w-[26rem] text-lg leading-relaxed md:text-xl md:leading-relaxed">
            Your calendar, messages and tasks, with what needs you at the top.
            Ask for it, or have it sent once a day.
          </p>
        </div>
        <figure className="min-w-0">
          <figcaption className="text-muted-foreground text-row mb-3">
            Sample brief
          </figcaption>
          <div className="border-border bg-card rounded-[1.25em] border p-[1em] text-[clamp(1.0625rem,0.9rem+0.7vw,1.625rem)] md:p-[1.3em]">
            <h3 className="text-[1.25em] leading-[1.2] tracking-[-0.025em] text-pretty">
              Your design review moved to 16:00, which clashes with the dentist.
            </h3>
            <div className="divide-border border-border mt-[1.1em] divide-y border-t">
              {SECTIONS.map(({ title, items }) => (
                <div
                  key={title}
                  className="grid gap-x-[2em] gap-y-1 py-[0.9em] leading-[1.4] last:pb-0 sm:grid-cols-[4em_1fr]"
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
