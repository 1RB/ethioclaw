import { CatHero } from "~/components/cat/cat-hero";
import { BigBubble } from "./big-bubble";
import { GiantField } from "./giant-field";
import { WideContainer } from "./wide-container";

/** The cat says it, and right below is the field to do it. */
export function HeroSection() {
  return (
    <section id="message" className="cat-gaze scroll-mt-16">
      {/* On a wide screen the drawing gives way until the field is in view too */}
      <CatHero
        as="h1"
        className="[--drawing:min(100cqw,clamp(36rem,(100svh-19rem)*2.94,100rem))]"
      />
      <WideContainer className="grid gap-y-5 pt-11 pb-12 md:grid-cols-2 md:items-end md:gap-x-12 md:pt-20 md:pb-16 lg:gap-x-20">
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
