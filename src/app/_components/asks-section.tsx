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
    text: "Compare three quiet hotels in Vienna",
    title: "Research",
    detail:
      "It searches the web and puts what it found side by side. You can also set up helpers for work like this.",
  },
] as const;

export function AsksSection() {
  return (
    <section id="asks" className="scroll-mt-32 pb-20 md:pb-32">
      <WideContainer>
        <DisplayHeading>Things you can text it</DisplayHeading>
        <dl className="mt-10 space-y-8 md:mt-14">
          {ASKS.map(({ text, title, detail }) => (
            <div
              key={title}
              className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2 md:items-center md:gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] lg:gap-20"
            >
              <dt>
                <span className="sr-only">{title}: </span>
                <BigBubble
                  from="me"
                  className="max-w-[min(90%,15em)] text-[clamp(1.25rem,1rem+1vw,2rem)] leading-[1.2] text-pretty"
                >
                  {text}
                </BigBubble>
              </dt>
              <dd className="max-w-[26rem] text-lg leading-relaxed">
                <span className="font-semibold">{title}</span>
                <span className="text-muted-foreground block">{detail}</span>
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-14 max-w-[24em] text-[clamp(1.5rem,1.1rem+1.6vw,2.75rem)] leading-[1.2] font-[450] tracking-[-0.03em] text-pretty md:mt-20">
          Type it, say it, or send it from Telegram.
        </p>
        <p className="text-muted-foreground mt-4 max-w-[34rem] text-lg leading-relaxed">
          Voice works in browsers that can recognise speech. Cards to approve
          always wait in the web app.
        </p>
      </WideContainer>
    </section>
  );
}
