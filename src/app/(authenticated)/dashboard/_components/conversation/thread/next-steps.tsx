"use client";

import { trpc } from "~/clients/trpc";
import { Button } from "~/components/ui/button";
import { STARTERS } from "~/lib/starters";
import { useShell } from "../../shell/shell-context";
import { focusComposer } from "../composer/composer-focus";
import { useComposerUi } from "../store/use-composer-ui";
import { useConnectStatus } from "../store/use-connect-status";
import { useConversation } from "../store/use-conversation";
import { useConversationActions } from "../store/use-conversation-actions";
import type { NextStep } from "./get-next-step";

const EVERY_WEEKDAY = "Catch me up every weekday at 8 am";

interface StepButton {
  label: string;
  onPick: () => void;
}

/** A few ways to go on, each one tap. */
export function NextSteps({ step }: { step: NextStep }) {
  const { send } = useConversationActions();
  const { dailyCheck } = useShell();
  const lastId = useConversation(
    ({ messages }) => messages[messages.length - 1]?.id ?? "",
  );
  const status = useConnectStatus(lastId);
  const isPasting = useComposerUi((state) => state.isPastingEmail);
  // A host that checks once a day can't keep the time
  const offersWeekdays = step === "every_weekday" && dailyCheck === null;
  const { data: overview, isFetching } = trpc.assistant.getOverview.useQuery(
    undefined,
    { enabled: offersWeekdays, refetchOnMount: "always" },
  );

  const getButtons = (): StepButton[] => {
    switch (step) {
      case "starters":
        return STARTERS.map(({ label, text, needsApp: toolkit }) => ({
          label,
          onPick: () =>
            send({
              text,
              action: toolkit && { type: "needs_app", toolkit },
            }),
        }));
      case "paste_email":
        if (isPasting || status === "connected" || status === "checking") {
          return [];
        }
        return [
          {
            label: "I'll paste an email instead",
            onPick: () => {
              useComposerUi.setState({ isPastingEmail: true });
              focusComposer();
            },
          },
        ];
      case "every_weekday": {
        const isUnscheduled =
          overview?.nextJob === null && !overview.briefScheduled;
        return offersWeekdays && !isFetching && isUnscheduled
          ? [
              {
                label: EVERY_WEEKDAY,
                onPick: () => send({ text: EVERY_WEEKDAY }),
              },
            ]
          : [];
      }
    }
  };

  return (
    <div className="flex flex-wrap gap-2 pt-3 transition-opacity duration-150 empty:hidden starting:opacity-0">
      {getButtons().map(({ label, onPick }) => (
        <Button
          key={label}
          variant="outline"
          size="touch"
          className="h-auto min-h-11 max-w-full rounded-full py-2 text-left font-normal text-balance whitespace-normal"
          onClick={onPick}
        >
          {label}
        </Button>
      ))}
    </div>
  );
}
