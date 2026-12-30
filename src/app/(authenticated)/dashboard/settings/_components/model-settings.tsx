"use client";

import { trpc } from "~/clients/trpc";
import {
  showSuccessToast,
  trpcToastOnError,
} from "~/components/core/toast-notifications";
import { RadioGroup } from "~/components/ui/radio-group";
import {
  allowedModelSchema,
  getUsedModel,
  MODEL_NAMES,
  type AllowedModel,
} from "~/server/api/routers/trustclaw/allowed-models.schema";
import { RadioRow } from "./radio-row";
import { SettingsSection } from "./settings-section";

const MODELS: { value: AllowedModel; description: string }[] = [
  {
    value: "claude-sonnet-5-6",
    description: "Most capable",
  },
  {
    value: "claude-haiku-5-5",
    description: "Lasts longer each day",
  },
];

export function ModelSettings({ currentModel }: { currentModel: string }) {
  const utils = trpc.useUtils();
  const updateSettings = trpc.trustclaw.updateSettings.useMutation({
    // The last choice wins
    scope: { id: "model" },
    onError: trpcToastOnError,
    onSuccess: () => utils.trustclaw.getInstance.invalidate(),
  });

  const current = getUsedModel(currentModel);
  // Shows the choice at once, and falls back to the old one if saving fails
  const selected =
    (updateSettings.isPending
      ? updateSettings.variables.anthropicModel
      : undefined) ?? current;

  const handleChange = async (value: string) => {
    const model = allowedModelSchema.safeParse(value);
    if (!model.success || model.data === selected) return;
    try {
      await updateSettings.mutateAsync({ anthropicModel: model.data });
      showSuccessToast("Model updated");
    } catch {
      // trpcToastOnError already told the user
    }
  };

  return (
    <SettingsSection title="Model" headingId="model">
      <RadioGroup
        aria-labelledby="model"
        value={selected}
        aria-busy={updateSettings.isPending}
        onValueChange={(value) => void handleChange(value)}
        className="gap-0"
      >
        {MODELS.map((model) => (
          <RadioRow
            key={model.value}
            label={MODEL_NAMES[model.value]}
            {...model}
          />
        ))}
      </RadioGroup>
    </SettingsSection>
  );
}
