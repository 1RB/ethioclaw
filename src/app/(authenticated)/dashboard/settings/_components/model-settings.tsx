"use client";

import { trpc } from "~/clients/trpc";
import {
  showSuccessToast,
  trpcToastOnError,
} from "~/components/core/toast-notifications";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import {
  allowedModelSchema,
  getUsedModel,
  type AllowedModel,
} from "~/server/api/routers/trustclaw/allowed-models.schema";
import { SettingsSection } from "./settings-section";

const MODELS: { value: AllowedModel; label: string; description: string }[] = [
  {
    value: "claude-sonnet-5-6",
    label: "Claude Sonnet 5.6",
    description: "Most capable",
  },
  {
    value: "claude-haiku-5-5",
    label: "Claude Haiku 5.5",
    description: "Lasts longer each day",
  },
];

export function ModelSettings({ currentModel }: { currentModel: string }) {
  const utils = trpc.useUtils();
  const updateSettings = trpc.trustclaw.updateSettings.useMutation({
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
    if (!model.success || model.data === current) return;
    try {
      await updateSettings.mutateAsync({ anthropicModel: model.data });
      showSuccessToast("Model updated");
    } catch {
      // trpcToastOnError already told the user
    }
  };

  return (
    <SettingsSection
      title="Model"
      description="The AI model that powers your assistant."
    >
      <Select
        value={selected}
        disabled={updateSettings.isPending}
        onValueChange={(value) => void handleChange(value)}
      >
        <SelectTrigger aria-label="Model" className="h-11! w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {MODELS.map((model) => (
            <SelectItem
              key={model.value}
              value={model.value}
              className="min-h-11 pointer-fine:min-h-9"
            >
              <span>{model.label}</span>
              <span className="text-muted-foreground ml-2">
                {model.description}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </SettingsSection>
  );
}
