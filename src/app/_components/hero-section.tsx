import { GiantField } from "./giant-field";
import { WideContainer } from "./wide-container";

/** One line, one sentence, one thing to do. Everything else is further down. */
export function HeroSection() {
  return (
    <section id="message" className="scroll-mt-16">
      <WideContainer className="flex min-h-[min(calc(100svh-4rem),58rem)] flex-col items-center justify-center pt-8 pb-[max(3rem,12svh)] text-center">
        <h1 className="text-[clamp(3.25rem,min(7.4vw,15svh),7.25rem)] leading-[0.98] font-[450] tracking-[-0.055em] text-balance">
          An assistant <span className="whitespace-nowrap">you text</span>
        </h1>
        <p className="text-muted-foreground mt-5 max-w-[34em] text-lg leading-relaxed text-pretty md:mt-7 md:text-xl md:leading-relaxed">
          It works in the apps you already use. By default, it asks before it
          sends, changes or deletes anything.
        </p>
        <GiantField
          place="hero"
          hasStarters
          shouldFocus
          className="mt-8 w-full max-w-[38rem] md:mt-11"
        />
      </WideContainer>
    </section>
  );
}
