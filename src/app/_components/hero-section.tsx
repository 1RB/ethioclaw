import { GiantField } from "./giant-field";
import { HeroApp } from "./hero-app";
import { HeroAsks } from "./hero-asks";
import { HeroSky } from "./hero-sky";
import { SentWord } from "./sent-word";
import { WideContainer } from "./wide-container";

/** One line, one sentence, one thing to do. Everything else is further down. */
export function HeroSection() {
  return (
    <section id="message" className="-mt-16 scroll-mt-16">
      <HeroSky>
        <WideContainer className="flex flex-col items-center pt-[calc(4rem+clamp(1.25rem,5.5svh,4rem))] text-center md:pt-[calc(4rem+clamp(1.5rem,9.5svh,7.5rem))]">
          <h1 className="text-[min(16.4vw,5.6rem)] leading-none font-[450] tracking-[-0.055em] md:text-[min(8.15vw,15svh,8rem)] md:whitespace-nowrap">
            <span className="block whitespace-nowrap md:inline">
              An assistant
            </span>{" "}
            <span className="mt-[0.12em] block whitespace-nowrap md:mt-0 md:inline">
              you <SentWord>text</SentWord>
            </span>
          </h1>
          <p className="text-foreground/85 mt-14 max-w-[23em] text-[1.0625rem] leading-[1.8] tracking-[-0.011em] text-balance md:mt-[3.75rem] md:max-w-[39em] md:text-xl md:leading-[1.75]">
            It works in <HeroApp slug="gmail" name="Gmail" after="," />{" "}
            <HeroApp slug="googlecalendar" name="Calendar" after="," />{" "}
            <HeroApp slug="slack" name="Slack" /> and other apps you already
            use, and by default asks before it sends, changes or deletes
            anything.
          </p>
          <GiantField
            place="hero"
            shouldFocus
            className="mt-7 w-full max-w-[38rem] md:mt-9"
          />
        </WideContainer>
        <HeroAsks />
      </HeroSky>
    </section>
  );
}
