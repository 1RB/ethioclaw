import { InlineApp } from "./inline-app";
import { WideContainer } from "./wide-container";

export function AppsSection() {
  return (
    <section className="from-muted to-background bg-linear-to-b to-[8rem] py-20 md:py-32">
      <WideContainer>
        <h2 className="text-muted-foreground max-w-[21em] text-[clamp(1.75rem,1.2rem+3vw,4.25rem)] leading-[1.18] font-[450] tracking-[-0.04em] text-pretty">
          <span className="text-foreground">Start with nothing connected.</span>{" "}
          Add <InlineApp slug="gmail" name="Gmail" />,{" "}
          <InlineApp slug="googlecalendar" name="Calendar" />,{" "}
          <InlineApp slug="slack" name="Slack" />,{" "}
          <InlineApp slug="notion" name="Notion" />,{" "}
          <InlineApp slug="github" name="GitHub" /> or any of{" "}
          <span className="text-foreground">1000+ apps</span> when a task needs
          one.
        </h2>
        <p className="text-muted-foreground mt-6 max-w-[34rem] text-lg leading-relaxed md:mt-8 md:text-xl md:leading-relaxed">
          Connections run through Composio. You can disconnect an app any time.
        </p>
      </WideContainer>
    </section>
  );
}
