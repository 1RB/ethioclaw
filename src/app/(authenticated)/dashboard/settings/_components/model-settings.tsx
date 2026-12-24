"use client";

import type { z } from "zod";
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
import { allowedModelSchema } from "~/server/api/routers/trustclaw/createInstance.schema";
import { SettingsSection } from "./settings-section";

type AllowedModel = z.infer<typeof allowedModelSchema>;

const MODELS: { value: AllowedModel; label: string; description: string }[] = [
  {
    value: "accounts/fireworks/models/kimi-k2p6",
    label: "Kimi K2.6",
    description: "Most capable",
  },
  {
    value: "accounts/fireworks/models/kimi-k2p5",
    label: "Kimi K2.5",
    description: "Faster",
  },
  {
    value: "accounts/fireworks/models/deepseek-v4-pro",
    label: "DeepSeek V4 Pro",
    description: "Strong at reasoning",
  },
  {
    value: "accounts/fireworks/models/glm-5p1",
    label: "GLM 5.1",
    description: "Efficient",
  },
];

export function ModelSettings({ currentModel }: { currentModel: string }) {
  const utils = trpc.useUtils();
  const updateSettings = trpc.trustclaw.updateSettings.useMutation({
    onError: trpcToastOnError,
    onSuccess: () => utils.trustclaw.getInstance.invalidate(),
  });

  const current = allowedModelSchema
    .catch("accounts/fireworks/models/kimi-k2p6")
    .parse(currentModel);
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
