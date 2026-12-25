"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { trpc } from "~/clients/trpc";
import {
  showSuccessToast,
  trpcToastOnError,
} from "~/components/core/toast-notifications";
import { Button } from "~/components/ui/button";
import { Checkbox } from "~/components/ui/checkbox";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "~/components/ui/form";
import { Input } from "~/components/ui/input";
import { Spinner } from "~/components/ui/spinner";
import { Switch } from "~/components/ui/switch";
import {
  setBriefScheduleInput,
  type SetBriefScheduleInput,
} from "~/server/api/routers/assistant/setBriefSchedule.schema";
import { TimezoneSelect } from "../../settings/_components/timezone-select";

export function BriefForm({ schedule }: { schedule: SetBriefScheduleInput }) {
  const utils = trpc.useUtils();
  const form = useForm<SetBriefScheduleInput>({
    resolver: zodResolver(setBriefScheduleInput),
    defaultValues: schedule,
    // Follows changes made from the task list without losing unsaved edits.
    values: schedule,
    resetOptions: { keepDirtyValues: true },
  });
  const setBriefSchedule = trpc.assistant.setBriefSchedule.useMutation({
    onError: trpcToastOnError,
    onSuccess: async () => {
      void utils.trustclaw.getCronJobs.invalidate();
      void utils.assistant.getOverview.invalidate();
      await utils.assistant.getBriefSchedule.invalidate();
    },
  });

  const handleSubmit = async (values: SetBriefScheduleInput) => {
    try {
      await setBriefSchedule.mutateAsync(values);
      form.reset(values);
      showSuccessToast(
        values.enabled === schedule.enabled
          ? "Brief schedule saved"
          : values.enabled
            ? "Morning brief is on"
            : "Morning brief is off",
      );
    } catch {
      // trpcToastOnError already told the user
      form.resetField("enabled");
    }
  };

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(handleSubmit)}
        className="border-border rounded-panel border p-4"
      >
        <FormField
          control={form.control}
          name="enabled"
          render={({ field }) => (
            <FormItem className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h2 className="text-section">Morning brief</h2>
                <p className="text-muted-foreground text-row mt-1 max-w-prose">
                  A short summary of your day from the apps you&apos;ve
                  connected, sent to you in the conversation.
                </p>
              </div>
              <FormControl>
                <Switch
                  aria-label="Morning brief"
                  className="relative mt-0.5 after:absolute after:-inset-3.5"
                  checked={field.value}
                  disabled={setBriefSchedule.isPending}
                  onCheckedChange={(checked) => {
                    field.onChange(checked);
                    void form.handleSubmit(handleSubmit, () =>
                      form.resetField("enabled"),
                    )();
                  }}
                />
              </FormControl>
            </FormItem>
          )}
        />
        <div className="mt-5 grid gap-4 @xl:grid-cols-[10rem_1fr]">
          <FormField
            control={form.control}
            name="time"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Time</FormLabel>
                <FormControl>
                  <Input type="time" className="h-11" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="timezone"
            render={({ field }) => (
              <FormItem className="min-w-0">
                <FormLabel>Time zone</FormLabel>
                <FormControl>
                  <TimezoneSelect {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <div className="mt-3 flex min-h-11 flex-wrap items-center justify-between gap-3">
          <FormField
            control={form.control}
            name="weekdaysOnly"
            render={({ field }) => (
              <FormItem className="flex items-center">
                <FormControl>
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={(checked) =>
                      field.onChange(checked === true)
                    }
                  />
                </FormControl>
                <FormLabel className="py-4">Weekdays only</FormLabel>
              </FormItem>
            )}
          />
          {form.formState.isDirty && (
            <Button
              type="submit"
              className="h-11 pointer-fine:h-9"
              disabled={setBriefSchedule.isPending}
            >
              {setBriefSchedule.isPending && <Spinner />}
              Save schedule
            </Button>
          )}
        </div>
      </form>
    </Form>
  );
}
