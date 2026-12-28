import { DisplayHeading } from "./display-heading";
import { SampleChat } from "./sample-chat/sample-chat";
import { WideContainer } from "./wide-container";

export function ApprovalSection() {
  return (
    <section id="approvals" className="bg-muted scroll-mt-16 py-16 md:py-28">
      <WideContainer>
        <DisplayHeading className="text-[clamp(3.75rem,1.4rem+10.4vw,13rem)] leading-[0.88] tracking-[-0.045em]">
          You press send
        </DisplayHeading>
        <div className="mt-8 grid gap-8 md:mt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.1fr)] lg:gap-16">
          <div className="text-muted-foreground max-w-[26rem] space-y-4 text-lg leading-relaxed md:text-xl md:leading-relaxed">
            <p>
              Emails, invites, edits and deletions wait on a card in the chat.
              What you approve is what runs. This is on by default, and you can
              turn it off in Settings.
            </p>
            <p className="max-lg:hidden">
              Forgot something? Just say it, and the card is written again.
              Unsend your message, and the card goes with it.
            </p>
          </div>
          <SampleChat />
        </div>
      </WideContainer>
    </section>
  );
}
