"use client";

import { trpc } from "~/clients/trpc";
import {
  showSuccessToast,
  trpcToastOnError,
} from "~/components/core/toast-notifications";
import { Label } from "~/components/ui/label";
import { RadioGroup, RadioGroupItem } from "~/components/ui/radio-group";
import {
  writingStyle,
  type WritingStyle,
} from "~/server/api/routers/trustclaw/updateIdentity.schema";
import { WRITING_STYLES } from "./writing-styles";

/** Radio buttons need a text for "no style of its own". */
const STANDARD = "standard";

interface WritingStyleFieldProps {
  current: string | null;
  /** An older assistant's own style stays below one chosen here. */
  hasOwnPersonality: boolean;
}

export function WritingStyleField({
  current,
  hasOwnPersonality,
}: WritingStyleFieldProps) {
  const utils = trpc.useUtils();
  const updateIdentity = trpc.trustclaw.updateIdentity.useMutation({
    onError: trpcToastOnError,
    onSuccess: () => utils.trustclaw.getInstance.invalidate(),
  });
  const pending = updateIdentity.isPending
    ? updateIdentity.variables.writingStyle
    : undefined;
  const saved = writingStyle.nullable().catch(null).parse(current);
  const selected = (pending === undefined ? saved : pending) ?? STANDARD;

  const handleChange = async (style: WritingStyle | null) => {
    try {
      await updateIdentity.mutateAsync({ writingStyle: style });
      showSuccessToast("Writing style updated");
    } catch {
      // trpcToastOnError already told the user
    }
  };

  // Going back to it would bring back the style from their setup, not this one.
  const canBeStandard = !hasOwnPersonality || saved === null;
  const options = [
    ...(canBeStandard
      ? [
          {
            value: STANDARD,
            label: "Standard",
            example: "Your 3 pm is on Thursday now. Want me to tell Priya?",
          },
        ]
      : []),
    ...WRITING_STYLES,
  ];

  return (
    <div>
      <p id="writing-style" className="text-sm font-medium">
        Writing style
      </p>
      <RadioGroup
        aria-labelledby="writing-style"
        value={selected}
        disabled={updateIdentity.isPending}
        onValueChange={(value) =>
          void handleChange(writingStyle.nullable().catch(null).parse(value))
        }
        className="mt-1 gap-0"
      >
        {options.map(({ value, label, example }) => (
          <Label
            key={value}
            className="flex min-h-11 cursor-pointer items-start gap-3 py-2 leading-normal"
          >
            <RadioGroupItem value={value} className="mt-0.5" />
            <span className="min-w-0">
              <span className="text-row block font-medium">{label}</span>
              <span className="text-muted-foreground text-row mt-0.5 block font-normal">
                {example}
              </span>
            </span>
          </Label>
        ))}
      </RadioGroup>
    </div>
  );
}
