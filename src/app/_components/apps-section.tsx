import { InlineApp } from "./inline-app";
import { WideContainer } from "./wide-container";

export function AppsSection() {
  return (
    <section className="py-20 md:py-36">
      <WideContainer>
        <h2 className="text-muted-foreground max-w-[17em] text-[clamp(1rem,min(1.2rem+5vw,11vw),6.75rem)] leading-[1.12] tracking-[-0.04em] text-pretty">
          It works in <InlineApp slug="gmail" name="Gmail" />,{" "}
          <InlineApp slug="googlecalendar" name="Calendar" />,{" "}
          <InlineApp slug="slack" name="Slack" />,{" "}
          <InlineApp slug="notion" name="Notion" />,{" "}
          <InlineApp slug="github" name="GitHub" /> and{" "}
          <span className="text-foreground">1000+ apps</span> in all.
        </h2>
        <p className="text-muted-foreground mt-8 max-w-[34rem] text-lg leading-relaxed md:mt-12 md:text-xl md:leading-relaxed">
          You can start without connecting anything. When a task needs an app,
          the assistant asks for it. Connections run through Composio.
        </p>
      </WideContainer>
    </section>
  );
}
