"use client";

import { useRef, useState } from "react";
import { trpc } from "~/clients/trpc";
import { Button } from "~/components/ui/button";
import { Label } from "~/components/ui/label";
import { Textarea } from "~/components/ui/textarea";
import { useAskAssistant } from "../../_components/use-ask-assistant";
import { getTimezoneOffer } from "../../settings/_components/account-timezone";
import { TimezoneOffer } from "../../settings/_components/timezone-offer";
import { useDeviceTimezone } from "../../settings/_components/use-device-timezone";

const EXAMPLES = [
  "Every weekday at 5 PM, list the emails I still need to answer",
  "Every Monday at 9 AM, summarize my calendar for the week",
  "On the 1st of each month, total what I spent on subscriptions",
];

export function NewAutomation() {
  const [text, setText] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const ask = useAskAssistant();
  const trimmed = text.trim();
  const { data } = trpc.trustclaw.getInstance.useQuery();
  const deviceTimezone = useDeviceTimezone();

  const submit = () => {
    if (!trimmed) return;
    // Until a timezone is chosen the account's is UTC, which isn't what someone
    // means by "5 PM". The same goes for one that hasn't loaded.
    const timezone = getTimezoneOffer(data?.timezone ?? "UTC", deviceTimezone);
    ask({
      action: { type: "schedule" },
      text: `Set up a scheduled task for this: ${trimmed}${
        timezone
          ? `\n\nMy timezone is ${timezone}. Schedule it in that one, unless I named another.`
          : ""
      }`,
    });
  };

  return (
    <section>
      <h2 className="text-section">
        <Label htmlFor="new-automation" className="text-section">
          New automation
        </Label>
      </h2>
      <p className="text-muted-foreground text-row mt-1 max-w-prose">
        Say what should happen and when. Your assistant sets it up in the
        conversation.
      </p>
      {data && (
        <div className="mt-4 empty:hidden">
          <TimezoneOffer savedTimezone={data.timezone} />
        </div>
      )}
      <form
        className="mt-4"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <Textarea
          id="new-automation"
          ref={inputRef}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Every Friday at 4 PM, draft my weekly update"
        />
        <ul className="mt-2">
          {EXAMPLES.map((example) => (
            <li key={example}>
              <Button
                type="button"
                variant="ghost"
                className="text-muted-foreground -mx-3 h-auto min-h-11 max-w-[calc(100%+1.5rem)] justify-start px-3 text-left font-normal whitespace-normal pointer-fine:min-h-9"
                onClick={() => {
                  setText(example);
                  inputRef.current?.focus();
                }}
              >
                {example}
              </Button>
            </li>
          ))}
        </ul>
        <Button
          type="submit"
          className="mt-3 h-11 pointer-fine:h-9"
          disabled={!trimmed}
        >
          Set it up
        </Button>
      </form>
    </section>
  );
}
