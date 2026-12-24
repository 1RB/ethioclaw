"use client";

import { useState } from "react";
import type { z } from "zod";
import { trpc } from "~/clients/trpc";
import {
  showSuccessToast,
  trpcToastOnError,
} from "~/components/core/toast-notifications";
import { Button } from "~/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { Spinner } from "~/components/ui/spinner";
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
  const [selectedModel, setSelectedModel] = useState<AllowedModel>(() =>
    allowedModelSchema
      .catch("accounts/fireworks/models/kimi-k2p6")
      .parse(currentModel),
  );
  const utils = trpc.useUtils();
  const updateSettings = trpc.trustclaw.updateSettings.useMutation({
    onError: trpcToastOnError,
    onSuccess: () => utils.trustclaw.getInstance.invalidate(),
  });

  const handleSave = async () => {
    try {
      await updateSettings.mutateAsync({ anthropicModel: selectedModel });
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
        value={selectedModel}
        onValueChange={(value) => {
          const model = allowedModelSchema.safeParse(value);
          if (model.success) setSelectedModel(model.data);
        }}
      >
        <SelectTrigger aria-label="Model" className="h-11! w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {MODELS.map((model) => (
            <SelectItem
              key={model.value}
              value={model.value}
              className="min-h-11 sm:min-h-9"
            >
              <span>{model.label}</span>
              <span className="text-muted-foreground ml-2">
                {model.description}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button
        variant="outline"
        className="mt-3 h-11 sm:h-9"
        disabled={selectedModel === currentModel || updateSettings.isPending}
        onClick={() => void handleSave()}
      >
        {updateSettings.isPending && <Spinner />}
        Save
      </Button>
    </SettingsSection>
  );
}
