import { BigBubble } from "./big-bubble";
import { GiantField } from "./giant-field";
import { WideContainer } from "./wide-container";

export function HeroSection() {
  return (
    <section id="message" className="scroll-mt-16">
      <WideContainer className="flex flex-col pt-[clamp(0.5rem,3svh,3rem)] pb-10 md:min-h-[min(calc(100svh-4rem),62rem,60vw)] md:pb-12">
        <div className="md:grid md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:gap-x-8">
          <h1 className="text-[min(21vw,11.5svh)] leading-[0.92] tracking-[-0.045em] md:contents md:text-[min(12.2vw,20svh,14rem)]">
            <span className="-ml-[0.05em] block md:col-span-2">
              An <br className="md:hidden" />
              assistant{" "}
            </span>
            <span className="animate-bubble-send bg-bubble-me text-bubble-me-foreground relative mt-[0.14em] -mr-2 ml-auto block w-fit origin-bottom-right rounded-full px-[0.37em] pt-[0.2em] pb-[0.3em] whitespace-nowrap md:col-start-2 md:-mr-5">
              you text
              <span
                aria-hidden
                style={{ animationDelay: "420ms" }}
                className="animate-reaction-in bg-popover border-border absolute -top-[0.16em] -left-[0.06em] flex h-[0.42em] items-center rounded-full border px-[0.13em] text-[1em]"
              >
                <span className="text-[0.24em] leading-none tracking-normal">
                  👍
                </span>
              </span>
            </span>
          </h1>
          <div className="space-y-0.5 text-[clamp(1.0625rem,0.75rem+1vw,1.875rem)] max-md:mt-[min(1.5rem,3svh)] md:col-start-1 md:row-start-2 md:pt-4">
            <BigBubble from="them" joinsBelow>
              I work in the apps you already use.
            </BigBubble>
            <BigBubble from="them" joinsAbove className="max-w-[22em]">
              By default, I ask before I send, change or delete anything.
            </BigBubble>
          </div>
        </div>
        <GiantField
          place="hero"
          hasStarters
          shouldFocus
          className="mt-[min(1.75rem,3.5svh)] md:mt-[clamp(1.75rem,7svh,5rem)]"
        />
      </WideContainer>
    </section>
  );
}
