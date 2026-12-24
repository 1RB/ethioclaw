"use client";

import { Check } from "lucide-react";
import { trpc } from "~/clients/trpc";
import { trpcToastOnError } from "~/components/core/toast-notifications";
import { Button } from "~/components/ui/button";
import { Spinner } from "~/components/ui/spinner";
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
  const linkTelegram = trpc.trustclaw.linkTelegram.useMutation({
    onError: trpcToastOnError,
  });
  const { token, botUsername } = linkTelegram.data ?? {};

  const { data } = trpc.trustclaw.getInstance.useQuery(undefined, {
    refetchInterval: (query) =>
      token && !query.state.data?.instance?.telegramChatId ? 3_000 : false,
  });
  const linked = !!data?.instance?.telegramChatId;

  const handleCreateLink = async () => {
    try {
      await linkTelegram.mutateAsync();
    } catch {
      // trpcToastOnError already told the user
    }
  };

  return (
    <>
      <div className="border-border border-y py-5" aria-live="polite">
        {linked ? (
          <p className="flex items-center gap-2 text-sm font-medium">
            <Check className="size-4" />
            Telegram is linked
          </p>
        ) : token && botUsername ? (
          <TelegramLink token={token} botUsername={botUsername} />
        ) : (
          <Button
            variant="outline"
            className="h-11 shadow-none"
            disabled={linkTelegram.isPending}
            onClick={() => void handleCreateLink()}
          >
            {linkTelegram.isPending && <Spinner />}
            Create a link
          </Button>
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
          variant={linked ? "default" : "outline"}
          className="h-11 flex-1 shadow-none"
          disabled={finishing}
          onClick={onComplete}
        >
          {finishing && <Spinner />}
          {linked ? "Finish" : "Skip for now"}
        </Button>
      </div>
    </>
  );
}
