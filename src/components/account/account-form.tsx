"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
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
import { Spinner } from "~/components/ui/spinner";
import { cn } from "~/lib/utils";
import {
  registerInput,
  signInInput,
  type AccountInput,
} from "./account-form.schema";
import type { AccountPanelMode } from "./account-panel-store";
import { PasswordInput } from "./password-input";
import type { AccountError } from "./request-account";
import { suggestEmail } from "./suggest-email";

/** At once, while it still counts as their tap or key: setFocus of the form waits. */
function focusPassword(form: HTMLFormElement | null): void {
  form?.querySelector<HTMLInputElement>('input[name="password"]')?.focus();
}

const FIELD =
  "h-12 rounded-control md:text-base focus-visible:border-foreground focus-visible:ring-foreground/12";

interface AccountFormProps {
  mode: AccountPanelMode;
  submitLabel: string;
  isBusy: boolean;
  /** Both fields and the button in one row where there is room. */
  isWide?: boolean;
  onSubmit: (input: AccountInput) => Promise<AccountError | null>;
  /** For an email that has an account. Without it that is only said. */
  onSignInInstead?: () => void;
}

/** Email and password, for a new account and for signing in. Switching keeps both. */
export function AccountForm({
  mode,
  submitLabel,
  isBusy,
  isWide = false,
  onSubmit,
  onSignInInstead,
}: AccountFormProps) {
  const isRegister = mode === "register";
  const form = useForm<AccountInput>({
    resolver: zodResolver(isRegister ? registerInput : signInInput),
    defaultValues: { login: "", password: "" },
  });
  const { errors } = form.formState;
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const [isTaken, setIsTaken] = useState(false);

  const [shownMode, setShownMode] = useState(mode);
  if (shownMode !== mode) {
    setShownMode(mode);
    setSuggestion(null);
    setIsTaken(false);
  }

  useEffect(() => form.clearErrors(), [form, mode]);

  const handleSubmit = async (input: AccountInput) => {
    setIsTaken(false);
    const error = await onSubmit(input);
    if (!error) return;
    const { field, message } = error;
    setIsTaken(error.isTaken === true);
    form.setError(field, { message }, { shouldFocus: field !== "root" });
  };

  const handleLoginKey = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter" || form.getValues("password")) return;
    event.preventDefault();
    focusPassword(event.currentTarget.form);
  };

  return (
    <Form {...form}>
      <form
        // Sent before this code runs, GET would put the password in the address
        method="post"
        noValidate
        aria-busy={isBusy}
        className={cn(
          "grid grid-cols-[minmax(0,1fr)] gap-3 group-data-short/panel:gap-2",
          isWide && "md:grid-cols-[1fr_1fr_auto] md:items-start",
        )}
        onSubmit={(event) => void form.handleSubmit(handleSubmit)(event)}
      >
        <FormField
          control={form.control}
          name="login"
          render={({ field }) => (
            <FormItem className="content-start gap-1.5">
              <FormLabel className="min-h-4.5">
                {isRegister ? "Email" : "Email or username"}
              </FormLabel>
              <FormControl>
                <Input
                  {...field}
                  type={isRegister ? "email" : "text"}
                  inputMode="email"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  enterKeyHint="next"
                  readOnly={isBusy}
                  className={FIELD}
                  onKeyDown={handleLoginKey}
                  onChange={(event) => {
                    field.onChange(event);
                    setSuggestion(null);
                    setIsTaken(false);
                  }}
                  onBlur={() => {
                    field.onBlur();
                    if (isRegister) setSuggestion(suggestEmail(field.value));
                  }}
                />
              </FormControl>
              {suggestion && !isBusy && (
                <button
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    form.setValue("login", suggestion, {
                      shouldValidate: form.formState.isSubmitted,
                    });
                    setSuggestion(null);
                  }}
                  className="focus-visible:ring-ring text-detail relative w-fit max-w-full rounded-sm text-left break-words outline-none after:absolute after:-inset-x-2 after:-inset-y-3 focus-visible:ring-2"
                >
                  Did you mean{" "}
                  <span className="font-medium underline underline-offset-2">
                    {suggestion}
                  </span>
                  ?
                </button>
              )}
              <div
                role="alert"
                className="flex flex-wrap items-center gap-x-1.5 empty:hidden"
              >
                <FormMessage />
                {isTaken && onSignInInstead && (
                  <button
                    type="button"
                    onClick={({ currentTarget }) => {
                      const { form: element } = currentTarget;
                      onSignInInstead();
                      // This button goes away. On touch the keyboard stays down
                      if (window.matchMedia("(pointer: fine)").matches) {
                        focusPassword(element);
                      }
                    }}
                    className="focus-visible:ring-ring relative rounded-sm text-sm font-medium underline underline-offset-2 outline-none after:absolute after:-inset-x-2 after:-inset-y-3 focus-visible:ring-2"
                  >
                    Sign in instead
                  </button>
                )}
              </div>
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem className="flex flex-wrap items-baseline justify-between gap-1.5">
              <FormLabel className="min-h-4.5">
                {isRegister ? "Choose a password" : "Password"}
              </FormLabel>
              {isRegister && (
                <FormDescription
                  className={cn(
                    "text-detail leading-4.5",
                    isWide && "md:order-1",
                    isWide && errors.password && "md:hidden",
                  )}
                >
                  8 characters or more
                </FormDescription>
              )}
              <FormControl>
                <PasswordInput
                  {...field}
                  autoComplete={
                    isRegister ? "new-password" : "current-password"
                  }
                  enterKeyHint="go"
                  readOnly={isBusy}
                  className={FIELD}
                />
              </FormControl>
              <FormMessage role="alert" className="w-full" />
            </FormItem>
          )}
        />
        {errors.root && (
          <p
            role="alert"
            className={cn(
              "text-destructive text-sm",
              isWide && "md:order-last md:col-span-full",
            )}
          >
            {errors.root.message}
          </p>
        )}
        <Button
          type="submit"
          size="touch"
          disabled={isBusy}
          className={cn(
            "relative mt-1 h-auto min-h-12 w-full px-10 whitespace-normal group-data-short/panel:mt-0",
            isBusy && "disabled:opacity-100",
            isWide && "md:mt-6 md:w-auto md:whitespace-nowrap",
          )}
        >
          {isBusy && <Spinner className="absolute left-3.5" />}
          {submitLabel}
        </Button>
      </form>
    </Form>
  );
}
