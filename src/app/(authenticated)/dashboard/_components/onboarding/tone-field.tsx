"use client";

import { RadioGroup, RadioGroupItem } from "~/components/ui/radio-group";
import { TONES } from "./onboarding.consts";
import type { SetupStepInput } from "./setup-step.schema";

interface ToneFieldProps {
  value: SetupStepInput["writingStyle"];
  onChange: (value: string) => void;
}

export function ToneField({ value, onChange }: ToneFieldProps) {
  return (
    <fieldset>
      <legend className="text-row font-medium">Writing style</legend>
      <RadioGroup
        value={value}
        onValueChange={onChange}
        aria-label="Writing style"
        className="divide-border border-border mt-3 gap-0 divide-y border-y"
      >
        {TONES.map(({ value: tone, label, example }) => (
          <label
            key={tone}
            htmlFor={`tone-${tone}`}
            className="flex cursor-pointer items-start gap-3 py-3.5"
          >
            <RadioGroupItem
              id={`tone-${tone}`}
              value={tone}
              className="mt-0.5"
            />
            <span className="text-row min-w-0">
              <span className="font-medium">{label}</span>
              <span className="text-muted-foreground mt-1 block leading-relaxed">
                {example}
              </span>
            </span>
          </label>
        ))}
      </RadioGroup>
    </fieldset>
  );
}
