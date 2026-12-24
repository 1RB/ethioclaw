"use client";

import { useRef, useState } from "react";
import { ArrowUp } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Textarea } from "~/components/ui/textarea";
import { useAskAssistant } from "../use-ask-assistant";

const MAX_LENGTH = 50_000;

const STARTERS = [
  { label: "Draft an email", text: "Draft an email to " },
  { label: "Look something up", text: "Look up " },
  { label: "Remind me", text: "Remind me to " },
];

export function AskBox({ assistantName }: { assistantName: string }) {
  const askAssistant = useAskAssistant();
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const prompt = value.trim();

  const submit = () => {
    if (prompt) askAssistant({ text: prompt });
  };

  const handleStarter = (text: string) => {
    setValue(text);
    inputRef.current?.focus();
  };

  return (
    <div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="border-input bg-card focus-within:border-ring focus-within:ring-ring/30 rounded-2xl border transition-[border-color,box-shadow] focus-within:ring-[3px]"
      >
        <Textarea
          ref={inputRef}
          aria-label={`Message ${assistantName}`}
          placeholder={`What can ${assistantName} do for you?`}
          value={value}
          maxLength={MAX_LENGTH}
          enterKeyHint="send"
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
            e.preventDefault();
            submit();
          }}
          className="max-h-60 min-h-20 resize-none border-0 bg-transparent px-4 pt-4 pb-0 text-base shadow-none focus-visible:ring-0 md:text-base dark:bg-transparent"
        />
        <div className="flex justify-end p-2">
          <Button
            type="submit"
            size="icon"
            aria-label="Send"
            disabled={!prompt}
            className="size-11 rounded-xl"
          >
            <ArrowUp />
          </Button>
        </div>
      </form>
      {value === "" && (
        <div className="mt-3 flex flex-wrap gap-2">
          {STARTERS.map(({ label, text }) => (
            <Button
              key={label}
              variant="secondary"
              className="h-11 font-normal md:h-9"
              onClick={() => handleStarter(text)}
            >
              {label}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
