import { CatHero } from "~/components/cat/cat-hero";
import { BigBubble } from "./big-bubble";
import { GiantField } from "./giant-field";
import { WideContainer } from "./wide-container";

/** The cat says it, and right below is the field to do it. */
export function HeroSection() {
  return (
    <section id="message" className="scroll-mt-16">
      {/* On a wide screen the drawing gives way until the field is in view too */}
      <CatHero
        as="h1"
        className="[&>svg:last-child]:max-w-[clamp(36rem,(100svh-19rem)*2.74,100rem)]"
      />
      <WideContainer className="grid gap-y-5 pt-5 pb-12 md:grid-cols-2 md:items-end md:gap-x-12 md:pt-8 md:pb-16 lg:gap-x-20">
        <div className="space-y-0.5 text-[clamp(1rem,0.8rem+0.75vw,1.5rem)]">
          <BigBubble from="them" joinsBelow>
            I&apos;m an AI assistant. I work in the apps you already use.
          </BigBubble>
          <BigBubble from="them" joinsAbove>
            By default, I ask before I send, change or delete anything.
          </BigBubble>
        </div>
        <GiantField place="hero" shouldFocus />
      </WideContainer>
    </section>
  );
}
