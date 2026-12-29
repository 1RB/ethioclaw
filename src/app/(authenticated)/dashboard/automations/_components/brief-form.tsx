"use client";

import { useEffect, useRef } from "react";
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

const isSame = (a: SetBriefScheduleInput, b: SetBriefScheduleInput) =>
  a.enabled === b.enabled &&
  a.time === b.time &&
  a.timezone === b.timezone &&
  a.weekdaysOnly === b.weekdaysOnly;

/** Off, it is set up and turned on with one button. On, each change saves itself. */
export function BriefForm({ schedule }: { schedule: SetBriefScheduleInput }) {
  const isOn = schedule.enabled;
  const wasOnRef = useRef(isOn);
  const scheduleRef = useRef(schedule);
  const powerRef = useRef<HTMLButtonElement>(null);
  const utils = trpc.useUtils();
  const form = useForm<SetBriefScheduleInput>({
    resolver: zodResolver(setBriefScheduleInput),
    defaultValues: schedule,
    // Follows changes made from the task list without losing unsaved edits.
    values: schedule,
    resetOptions: { keepDirtyValues: true },
  });
  const setBriefSchedule = trpc.assistant.setBriefSchedule.useMutation({
    // One after the other, so an older change never lands on a newer one
    scope: { id: "brief-schedule" },
    onError: trpcToastOnError,
    onSuccess: async () => {
      void utils.trustclaw.getCronJobs.invalidate();
      void utils.assistant.getOverview.invalidate();
      await utils.assistant.getBriefSchedule.invalidate();
    },
  });

  const { isPending } = setBriefSchedule;
  // A change meanwhile would get lost, or turn it on again
  const isSwitching = isPending && setBriefSchedule.variables.enabled !== isOn;
  const isTurningOff = isSwitching && isOn;

  useEffect(() => {
    scheduleRef.current = schedule;
  }, [schedule]);

  // The switch and the button take each other's place
  useEffect(() => {
    if (isPending || wasOnRef.current === isOn) return;
    wasOnRef.current = isOn;
    if (document.activeElement === document.body) {
      powerRef.current?.focus({ preventScroll: true });
    }
  }, [isOn, isPending]);

  const handleSubmit = async (values: SetBriefScheduleInput) => {
    if (!isPending && isSame(values, schedule)) return;
    // Whatever was changed meanwhile saves itself
    const isLatest = () =>
      isSame({ ...form.getValues(), enabled: values.enabled }, values);
    try {
      await setBriefSchedule.mutateAsync(values);
      if (isLatest()) form.reset(values, { keepDirtyValues: false });
      if (values.enabled !== isOn) {
        showSuccessToast(
          values.enabled ? "Morning brief is on" : "Morning brief is off",
        );
      }
    } catch {
      // trpcToastOnError already told the user
      if (isOn && isLatest()) {
        form.reset(scheduleRef.current, { keepDirtyValues: false });
      }
    }
  };
  const handleTurnOn = form.handleSubmit((values) =>
    handleSubmit({ ...values, enabled: true }),
  );
  const handleTurnOff = form.handleSubmit(
    (values) => handleSubmit({ ...values, enabled: false }),
    () => handleSubmit({ ...schedule, enabled: false }),
  );
  const saveIfOn = () => {
    if (isOn && !isTurningOff) void form.handleSubmit(handleSubmit)();
  };

  return (
    <Form {...form}>
      <form onSubmit={handleTurnOn}>
        <div className="flex items-start justify-between gap-4">
          <p className="text-muted-foreground text-row max-w-prose min-w-0">
            A short summary of your day from the apps you&apos;ve connected,
            sent to you in the conversation.
          </p>
          {isOn && (
            <Switch
              ref={powerRef}
              aria-label="Morning brief"
              className="relative mt-0.5 after:absolute after:-inset-3.5"
              checked={!isTurningOff}
              disabled={isTurningOff}
              onCheckedChange={() => void handleTurnOff()}
            />
          )}
        </div>
        <fieldset disabled={isSwitching} className="min-w-0">
          <div className="mt-5 grid gap-4 @xl:grid-cols-[10rem_1fr]">
            <FormField
              control={form.control}
              name="time"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Time</FormLabel>
                  <FormControl>
                    <Input
                      type="time"
                      className="h-11"
                      {...field}
                      onBlur={() => {
                        field.onBlur();
                        saveIfOn();
                      }}
                    />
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
                    <TimezoneSelect
                      {...field}
                      onChange={(event) => {
                        field.onChange(event);
                        saveIfOn();
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <div className="mt-3 flex min-h-11 items-center gap-3">
            <FormField
              control={form.control}
              name="weekdaysOnly"
              render={({ field }) => (
                <FormItem className="flex items-center">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={(checked) => {
                        field.onChange(checked === true);
                        saveIfOn();
                      }}
                    />
                  </FormControl>
                  <FormLabel className="py-4">Weekdays only</FormLabel>
                </FormItem>
              )}
            />
            {isOn && isPending && <Spinner className="text-muted-foreground" />}
          </div>
        </fieldset>
        {!isOn && (
          <Button
            ref={powerRef}
            type="submit"
            size="fit"
            className="mt-2 w-full"
            disabled={isPending}
          >
            {isPending && <Spinner />}
            Turn on morning brief
          </Button>
        )}
      </form>
    </Form>
  );
}
