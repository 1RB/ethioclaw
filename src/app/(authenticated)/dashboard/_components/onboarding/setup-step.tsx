"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import moment from "moment-timezone";
import { useForm } from "react-hook-form";
import { trpc } from "~/clients/trpc";
import {
  showErrorToast,
  trpcToastOnError,
} from "~/components/core/toast-notifications";
import { Button } from "~/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "~/components/ui/form";
import { Input } from "~/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { Spinner } from "~/components/ui/spinner";
import { DEFAULT_NAME, MODELS } from "./onboarding.consts";
import { setupStepInput, type SetupStepInput } from "./setup-step.schema";
import { ToneField } from "./tone-field";

interface SetupStepProps {
  defaultValues: SetupStepInput;
  onCreated: () => void;
}

export function SetupStep({ defaultValues, onCreated }: SetupStepProps) {
  const utils = trpc.useUtils();
  const form = useForm<SetupStepInput>({
    resolver: zodResolver(setupStepInput),
    defaultValues,
  });

  const saveState = trpc.trustclaw.saveOnboardingState.useMutation({
    onError: trpcToastOnError,
  });
  const createInstance = trpc.trustclaw.createInstance.useMutation({
    onError: trpcToastOnError,
    onSuccess: () => {
      void utils.trustclaw.getInstance.invalidate();
      void utils.trustclaw.getStatus.invalidate();
    },
  });
  const updateSettings = trpc.trustclaw.updateSettings.useMutation({
    onError: () =>
      showErrorToast(
        "Your time zone wasn't saved. Set it in Settings so scheduled work runs on time.",
      ),
  });

  const handleSubmit = async (values: SetupStepInput) => {
    try {
      // createInstance builds the assistant from the saved state, so this comes first.
      await saveState.mutateAsync({
        ...values,
        name: values.name.trim() || DEFAULT_NAME,
        currentStep: "apps",
        // An earlier setup asked for these. Nothing shows them anymore, so an old
        // answer must not shape the new assistant unseen.
        personality: "",
        emoji: "",
        lore: "",
      });
      await createInstance.mutateAsync({
        anthropicModel: values.anthropicModel,
      });
    } catch {
      return;
    }

    try {
      await updateSettings.mutateAsync({ timezone: moment.tz.guess() });
    } catch {
      // onError told the user; the assistant exists, so setup goes on
    }
    onCreated();
  };

  const { isSubmitting } = form.formState;

  return (
    <Form {...form}>
      <form
        className="space-y-8"
        onSubmit={(e) => void form.handleSubmit(handleSubmit)(e)}
      >
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  placeholder={DEFAULT_NAME}
                  maxLength={30}
                  autoComplete="off"
                  className="h-11"
                />
              </FormControl>
              <FormDescription>
                Leave it empty to use {DEFAULT_NAME}.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="writingStyle"
          render={({ field }) => (
            <ToneField value={field.value} onChange={field.onChange} />
          )}
        />
        <FormField
          control={form.control}
          name="anthropicModel"
          render={({ field }) => (
            <FormItem className="flex flex-wrap items-center justify-between gap-3">
              <FormLabel>Model</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger className="w-56 max-w-full data-[size=default]:h-11">
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {MODELS.map(({ value, label }) => (
                    <SelectItem key={value} value={value} className="min-h-11 md:min-h-9">
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage className="w-full" />
            </FormItem>
          )}
        />
        <Button type="submit" className="h-11 w-full" disabled={isSubmitting}>
          {isSubmitting && <Spinner />}
          {isSubmitting ? "Creating your assistant" : "Continue"}
        </Button>
      </form>
    </Form>
  );
}
