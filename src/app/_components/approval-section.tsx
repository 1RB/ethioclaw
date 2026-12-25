import { DisplayHeading } from "./display-heading";
import { SampleChat } from "./sample-chat/sample-chat";
import { WideContainer } from "./wide-container";

export function ApprovalSection() {
  return (
    <section id="approvals" className="bg-muted scroll-mt-16 py-12 md:py-24">
      <WideContainer className="grid gap-y-7 md:grid-cols-[minmax(0,1fr)_minmax(0,25rem)] md:grid-rows-[1fr_auto] md:gap-x-10 lg:grid-cols-[minmax(0,1fr)_28rem] lg:gap-x-20 lg:gap-y-10">
        <DisplayHeading className="text-[clamp(3.25rem,1rem+9.4vw,11rem)] leading-[0.88] tracking-[-0.045em] md:self-end">
          You press send
        </DisplayHeading>
        <SampleChat className="md:col-start-2 md:row-span-2 md:row-start-1" />
        <div className="text-muted-foreground max-w-[30rem] space-y-4 text-lg leading-relaxed md:text-xl md:leading-relaxed">
          <p>
            Emails, invites, edits and deletions wait on a card in the chat.
            What you approve is what runs. This is on by default, and you can
            turn it off in Settings.
          </p>
          <p className="max-md:hidden">
            Forgot something? Just say it, and the card is written again. Unsend
            your message, and the card goes with it.
          </p>
        </div>
      </WideContainer>
    </section>
  );
}
