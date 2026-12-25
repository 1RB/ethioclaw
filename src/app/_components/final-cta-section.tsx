import { CatMark } from "~/components/cat/cat-mark";
import { DisplayHeading } from "./display-heading";
import { GiantField } from "./giant-field";
import { WideContainer } from "./wide-container";

export function FinalCtaSection() {
  return (
    <section className="pt-20 md:pt-36">
      <WideContainer>
        <DisplayHeading className="text-[clamp(3.75rem,1.4rem+10.4vw,13rem)] leading-[0.88] tracking-[-0.045em]">
          Say hi
        </DisplayHeading>
        <GiantField place="end" className="mt-10 md:mt-16" />
        {/* It lies on the line of the footer */}
        <CatMark
          height={72}
          className="mt-16 -mb-px ml-auto block md:mt-24 md:h-28 md:w-auto"
        />
      </WideContainer>
    </section>
  );
}
