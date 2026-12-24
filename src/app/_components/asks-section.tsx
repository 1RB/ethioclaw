import { BigBubble } from "./big-bubble";
import { DisplayHeading } from "./display-heading";
import { WideContainer } from "./wide-container";

const ASKS = [
  {
    text: "Once a week, list my unpaid invoices",
    title: "Scheduled",
    detail: "It runs with the browser closed. Pause or delete it any time.",
  },
  {
    text: "Remember that I don't take calls before 10",
    title: "Memory",
    detail: "Read what it stored, add to it, or delete a single line.",
  },
  {
    text: "@Scout compare these three venues",
    title: "Crew",
    detail:
      "Specialists you set up, each with a role and instructions, under the same approval rules.",
  },
] as const;

export function AsksSection() {
  return (
    <section id="asks" className="scroll-mt-16 pb-20 md:pb-32">
      <WideContainer>
        <DisplayHeading className="max-w-[7em]">
          Things you can text it
        </DisplayHeading>
        <dl className="mt-10 space-y-10 md:mt-16 md:space-y-12">
          {ASKS.map(({ text, title, detail }) => (
            <div
              key={title}
              className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,2.6fr)] lg:items-end lg:gap-16"
            >
              <dt className="lg:order-last">
                <span className="sr-only">{title}: </span>
                <BigBubble
                  from="me"
                  className="-mr-2 max-w-[13em] py-[0.5em] text-[clamp(1.75rem,1rem+3.3vw,4.5rem)] leading-[1.12] font-medium tracking-[-0.035em] md:-mr-5"
                >
                  {text}
                </BigBubble>
              </dt>
              <dd className="max-w-[24rem] text-lg leading-relaxed lg:pb-3">
                <span className="font-semibold">{title}</span>
                <span className="text-muted-foreground block">{detail}</span>
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-14 max-w-[24em] text-[clamp(1.5rem,1.1rem+1.6vw,2.75rem)] leading-[1.2] font-medium tracking-[-0.025em] text-pretty md:mt-20">
          Type it, say it, or send it from Telegram.{" "}
          <span className="text-muted-foreground">
            Voice needs a browser with speech recognition. Approvals wait for
            you in the web app.
          </span>
        </p>
      </WideContainer>
    </section>
  );
}
