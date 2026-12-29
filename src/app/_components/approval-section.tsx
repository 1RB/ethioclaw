import { DisplayHeading } from "./display-heading";
import { SampleChat } from "./sample-chat/sample-chat";
import { WideContainer } from "./wide-container";

/** On the colour that the sky of the hero melts into. */
export function ApprovalSection() {
  return (
    <section id="approvals" className="bg-muted scroll-mt-16 py-16 md:py-28">
      <WideContainer className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.1fr)] lg:gap-16">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <DisplayHeading>You press send</DisplayHeading>
          <div className="text-muted-foreground mt-6 max-w-[26rem] space-y-4 text-lg leading-relaxed md:text-xl md:leading-relaxed lg:mt-8">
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
        </div>
        <SampleChat />
      </WideContainer>
    </section>
  );
}
