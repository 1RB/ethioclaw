import { HeroSky } from "./hero-sky";
import { LandingField } from "./landing-field";
import { WideContainer } from "./wide-container";

/** The page ends in the sky it began in, and the footer lies in its clouds. */
export function FinalCtaSection() {
  return (
    <section data-bar="clear">
      <HeroSky place="end">
        <WideContainer className="flex flex-col items-center pt-[max(8.5rem,24svh)] text-center">
          <h2 className="relative z-1 text-[min(25vw,7rem)] leading-none font-[450] tracking-[-0.055em] whitespace-nowrap md:text-[clamp(6.5rem,17svh,9.5rem)]">
            Say hi
          </h2>
          <LandingField className="mt-10 w-full max-w-[38rem] md:mt-12" />
        </WideContainer>
      </HeroSky>
    </section>
  );
}
