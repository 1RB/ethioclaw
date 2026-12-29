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
import { EmailSuggestion } from "./email-suggestion";
import { FIELD } from "./field-class";
import { PasswordInput } from "./password-input";
import type { AccountError } from "./request-account";
import { suggestEmail } from "./suggest-email";

/** At once, while it still counts as their tap or key: setFocus of the form waits. */
function focusPassword(form: HTMLFormElement | null): void {
  form?.querySelector<HTMLInputElement>('input[name="password"]')?.focus();
}

interface AccountFormProps {
  mode: AccountPanelMode;
  submitLabel: string;
  isBusy: boolean;
  defaultLogin?: string;
  /** Both fields and the button in one row where there is room. */
  isWide?: boolean;
  onSubmit: (input: AccountInput) => Promise<AccountError | null>;
  /** For an email that has an account. Without it that is only said. */
  onSignInInstead?: () => void;
  /** With what was typed as the login. Without it there is no way to reset. */
  onForgotPassword?: (login: string) => void;
}

/** Email and password, for a new account and for signing in. Switching keeps both. */
export function AccountForm({
  mode,
  submitLabel,
  isBusy,
  defaultLogin = "",
  isWide = false,
  onSubmit,
  onSignInInstead,
  onForgotPassword,
}: AccountFormProps) {
  const isRegister = mode === "register";
  const form = useForm<AccountInput>({
    resolver: zodResolver(isRegister ? registerInput : signInInput),
    defaultValues: { login: defaultLogin, password: "" },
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
                <EmailSuggestion
                  email={suggestion}
                  onAccept={() => {
                    form.setValue("login", suggestion, {
                      shouldValidate: form.formState.isSubmitted,
                    });
                    setSuggestion(null);
                  }}
                />
              )}
              <div
                role="alert"
                className="flex flex-wrap items-center gap-x-1.5 empty:hidden"
              >
                <FormMessage className="text-row" />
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
                    className="focus-visible:ring-ring text-row relative rounded-sm font-medium underline underline-offset-2 outline-none after:absolute after:-inset-x-2 after:-inset-y-3 focus-visible:ring-2"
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
              <FormLabel className="-order-2 min-h-4.5">
                {isRegister ? "Choose a password" : "Password"}
              </FormLabel>
              {isRegister && (
                <FormDescription
                  className={cn(
                    "text-detail -order-1 leading-4.5",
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
              {/* After the field for the Tab key, and above it to look at */}
              {!isRegister && onForgotPassword && (
                <button
                  type="button"
                  disabled={isBusy}
                  // Keeps the keyboard up
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() =>
                    onForgotPassword(form.getValues("login").trim())
                  }
                  className="focus-visible:ring-ring text-detail text-muted-foreground hover:text-foreground relative -order-1 rounded-sm leading-4.5 underline underline-offset-2 transition-colors outline-none after:absolute after:-inset-x-2 after:-top-4 after:-bottom-2.5 focus-visible:ring-2 disabled:opacity-50"
                >
                  Forgot password?
                </button>
              )}
              <FormMessage role="alert" className="text-row w-full" />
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
