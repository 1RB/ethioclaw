"use client";

import { useEffect, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "~/components/ui/button";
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
import { cn } from "~/lib/utils";
import { EmailSuggestion } from "./email-suggestion";
import { FIELD } from "./field-class";
import { requestResetLink } from "./request-reset-link";
import {
  resetRequestInput,
  type ResetRequestInput,
} from "./reset-request.schema";
import { suggestEmail } from "./suggest-email";

interface ResetRequestFormProps {
  defaultEmail: string;
  /** What gets the focus when it appears. */
  focusOn?: "field" | "button";
  /** The field and the button in one row where there is room. */
  isWide?: boolean;
  onEmailChange: (email: string) => void;
  onSubmit?: () => void;
  onSent: () => void;
}

/** One email, to get a link for a new password. */
export function ResetRequestForm({
  defaultEmail,
  focusOn,
  isWide = false,
  onEmailChange,
  onSubmit,
  onSent,
}: ResetRequestFormProps) {
  const form = useForm<ResetRequestInput>({
    resolver: zodResolver(resetRequestInput),
    defaultValues: { email: defaultEmail },
  });
  const { errors, isSubmitting } = form.formState;
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const isAskingRef = useRef(false);

  useEffect(() => {
    if (!focusOn) return;
    const target = focusOn === "field" ? "input" : "button[type=submit]";
    formRef.current
      ?.querySelector<HTMLElement>(target)
      ?.focus({ preventScroll: true });
  }, [focusOn]);

  const handleSubmit = async ({ email }: ResetRequestInput) => {
    // A second Enter can come before the button is off
    if (isAskingRef.current) return;
    isAskingRef.current = true;
    onEmailChange(email);
    onSubmit?.();
    const message = await requestResetLink(email);
    isAskingRef.current = false;
    if (message) form.setError("root", { message });
    else onSent();
  };

  return (
    <Form {...form}>
      <form
        ref={formRef}
        method="post"
        noValidate
        aria-busy={isSubmitting}
        className={cn(
          "grid grid-cols-[minmax(0,1fr)] gap-3 group-data-short/panel:gap-2",
          isWide && "md:grid-cols-[1fr_auto] md:items-start",
        )}
        onSubmit={(event) => void form.handleSubmit(handleSubmit)(event)}
      >
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem className="content-start gap-1.5">
              <FormLabel className="min-h-4.5">Email</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  type="email"
                  inputMode="email"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  enterKeyHint="send"
                  readOnly={isSubmitting}
                  className={FIELD}
                  onChange={(event) => {
                    field.onChange(event);
                    onEmailChange(event.target.value);
                    setSuggestion(null);
                  }}
                  onBlur={() => {
                    field.onBlur();
                    setSuggestion(suggestEmail(field.value));
                  }}
                />
              </FormControl>
              {suggestion && !isSubmitting && (
                <EmailSuggestion
                  email={suggestion}
                  onAccept={() => {
                    form.setValue("email", suggestion, {
                      shouldValidate: form.formState.isSubmitted,
                    });
                    onEmailChange(suggestion);
                    setSuggestion(null);
                  }}
                />
              )}
              <FormMessage role="alert" className="text-row" />
            </FormItem>
          )}
        />
        {errors.root && (
          <p
            role="alert"
            className={cn(
              "text-destructive text-row",
              isWide && "md:order-last md:col-span-full",
            )}
          >
            {errors.root.message}
          </p>
        )}
        <Button
          type="submit"
          size="touch"
          disabled={isSubmitting}
          className={cn(
            "relative mt-1 h-auto min-h-12 w-full px-10 whitespace-normal group-data-short/panel:mt-0",
            isSubmitting && "disabled:opacity-100",
            isWide && "md:mt-6 md:w-auto md:whitespace-nowrap",
          )}
        >
          {isSubmitting && <Spinner className="absolute left-3.5" />}
          Email me a link
        </Button>
      </form>
    </Form>
  );
}
