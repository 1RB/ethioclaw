import { ChevronDown } from "lucide-react";
import { BigBubble } from "./big-bubble";
import { DisplayHeading } from "./display-heading";
import { WideContainer } from "./wide-container";

const QUESTIONS = [
  {
    question: "Do you ever get it wrong?",
    answers: [
      "Yes. I'm built on AI models, and they make mistakes. Read a card before you approve it, above all when it pays or deletes.",
    ],
  },
  {
    question: "Could you send something I didn't see?",
    answers: [
      "Not while approvals are on. The card shows the full request, and that is what runs, with your edits in it.",
      "If I can't tell whether an action only reads, I treat it as a change and hold it. A card nobody answers expires after 72 hours.",
    ],
  },
  {
    question: "Do you get my passwords?",
    answers: [
      "Not for most apps. You sign in on the app's own page through OAuth, handled by Composio, so I don't receive that password.",
    ],
  },
  {
    question: "Where does code run?",
    answers: [
      "In a separate Composio environment, not on your device. Running it needs your approval too.",
    ],
  },
  {
    question: "How do I get rid of everything?",
    answers: [
      "Delete your assistant in Settings. That also removes its conversations, memories and schedules. Single memories can go at any time.",
      "Your account to sign in with stays until you ask us to remove it.",
    ],
  },
] as const;

export function QuestionsSection() {
  return (
    <section
      id="questions"
      className="from-background to-muted scroll-mt-16 bg-linear-to-b to-[8rem] py-20 md:py-32"
    >
      <WideContainer className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] lg:gap-20">
        <DisplayHeading className="lg:sticky lg:top-28 lg:self-start">
          Ask it the awkward questions
        </DisplayHeading>
        <div className="space-y-2 text-[clamp(1.125rem,0.9rem+0.8vw,1.75rem)]">
          {QUESTIONS.map(({ question, answers }, i) => (
            <details key={question} open={i === 0} className="group/question">
              <summary className="press bg-background border-border focus-visible:ring-ring group-open/question:bg-bubble-me group-open/question:text-bubble-me-foreground ml-auto flex min-h-11 w-fit max-w-[88%] cursor-pointer list-none items-center rounded-[1.25em] border px-[0.875em] py-[0.5em] leading-[1.3] tracking-[-0.02em] outline-none group-open/question:border-transparent focus-visible:ring-2 focus-visible:ring-offset-2 [&::-webkit-details-marker]:hidden">
                {question}
                <ChevronDown
                  aria-hidden
                  className="ml-[0.5em] size-[0.8em] shrink-0 opacity-60 transition-transform group-open/question:rotate-180 motion-reduce:transition-none"
                />
              </summary>
              <div className="space-y-0.5 pt-2.5 pb-6">
                {answers.map((answer, at) => (
                  <BigBubble
                    key={answer}
                    from="them"
                    joinsAbove={at > 0}
                    joinsBelow={at < answers.length - 1}
                    className="animate-bubble-in bg-background max-w-[min(92%,27em)]"
                  >
                    {answer}
                  </BigBubble>
                ))}
              </div>
            </details>
          ))}
        </div>
      </WideContainer>
    </section>
  );
}
