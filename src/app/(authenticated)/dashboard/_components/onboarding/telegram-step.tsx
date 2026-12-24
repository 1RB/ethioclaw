"use client";

import { Check } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Spinner } from "~/components/ui/spinner";
import { useTelegramLink } from "../../settings/_components/use-telegram-link";
import { TelegramLink } from "./telegram-link";

interface TelegramStepProps {
  finishing: boolean;
  onBack: () => void;
  onComplete: () => void;
}

export function TelegramStep({
  finishing,
  onBack,
  onComplete,
}: TelegramStepProps) {
  const { isLinked, link, isExpired, isCreating, createLink } =
    useTelegramLink();

  return (
    <>
      <div className="border-border border-y py-5" aria-live="polite">
        {isLinked ? (
          <p className="text-row flex items-center gap-2 font-medium">
            <Check className="size-4" />
            Telegram is linked
          </p>
        ) : link ? (
          <TelegramLink {...link} />
        ) : (
          <>
            {isExpired && (
              <p className="text-row mb-3">
                That link expired before it was used.
              </p>
            )}
            <Button
              variant="outline"
              className="h-11 shadow-none"
              disabled={isCreating}
              onClick={() => void createLink()}
            >
              {isCreating && <Spinner />}
              {isExpired ? "Create a new link" : "Create a link"}
            </Button>
          </>
        )}
      </div>
      <div className="mt-8 flex gap-2">
        <Button
          variant="ghost"
          className="h-11 px-5"
          disabled={finishing}
          onClick={onBack}
        >
          Back
        </Button>
        <Button
          variant={isLinked ? "default" : "outline"}
          className="h-11 flex-1 shadow-none"
          disabled={finishing}
          onClick={onComplete}
        >
          {finishing && <Spinner />}
          {isLinked ? "Finish" : "Skip for now"}
        </Button>
      </div>
    </>
  );
}
