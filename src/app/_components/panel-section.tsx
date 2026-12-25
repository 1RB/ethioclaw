import { DisplayHeading } from "./display-heading";
import { PanelDemo } from "./panel-demo";
import { WideContainer } from "./wide-container";

export function PanelSection() {
  return (
    <section id="panels" className="scroll-mt-16 py-20 md:py-36">
      <WideContainer className="grid items-end gap-12 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-20">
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
