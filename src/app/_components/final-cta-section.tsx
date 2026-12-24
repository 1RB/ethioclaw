import { DisplayHeading } from "./display-heading";
import { GiantField } from "./giant-field";
import { WideContainer } from "./wide-container";

export function FinalCtaSection() {
  return (
    <section className="py-20 md:py-36">
      <WideContainer>
        <DisplayHeading className="text-[clamp(3.75rem,1.4rem+10.4vw,13rem)] leading-[0.88] tracking-[-0.045em]">
          Say hi
        </DisplayHeading>
        <GiantField place="end" className="mt-10 md:mt-16" />
      </WideContainer>
    </section>
  );
}
