import { DisplayHeading } from "./display-heading";
import { PanelDemo } from "./panel-demo";
import { WideContainer } from "./wide-container";

export function PanelSection() {
  return (
    <section id="panels" className="scroll-mt-32 pb-20 md:pb-32">
      <WideContainer className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] lg:items-center lg:gap-20">
        <div className="lg:order-last">
          <DisplayHeading>Ask for a list, get one that works</DisplayHeading>
          <p className="text-muted-foreground mt-6 max-w-[30rem] text-lg leading-relaxed md:text-xl md:leading-relaxed">
            Trackers, checklists, tables and charts stay in the chat. Tick them
            there, and ask for an update when something changes.
          </p>
        </div>
        <PanelDemo />
      </WideContainer>
    </section>
  );
}
