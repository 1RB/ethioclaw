"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { FIELD } from "~/components/account/field-class";
import { PasswordInput } from "~/components/account/password-input";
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
import { Spinner } from "~/components/ui/spinner";
import { cn } from "~/lib/utils";
import type { ResetLink } from "../find-reset-link";
import {
  newPasswordInput,
  type NewPasswordInput,
} from "./new-password-form.schema";
import { useNewPassword } from "./use-new-password";

interface NewPasswordFormProps {
  link: ResetLink;
  onInvalidLink: () => void;
}

export function NewPasswordForm({ link, onInvalidLink }: NewPasswordFormProps) {
  const { isBusy, isSaved, submit } = useNewPassword(link, onInvalidLink);
  const form = useForm<NewPasswordInput>({
    resolver: zodResolver(newPasswordInput),
    defaultValues: { password: "" },
  });
  const { errors } = form.formState;

  const handleSubmit = async ({ password }: NewPasswordInput) => {
    const message = await submit(password);
    if (message) form.setError("root", { message });
  };

  return (
    <Form {...form}>
      <form
        // Sent before this code runs, GET would put the password in the address
        method="post"
        noValidate
        aria-busy={isBusy}
        className="grid grid-cols-[minmax(0,1fr)] gap-3"
        onSubmit={(event) => void form.handleSubmit(handleSubmit)(event)}
      >
        {/* Tells password managers which account it is for */}
        <input
          type="email"
          autoComplete="username"
          value={link.email}
          readOnly
          tabIndex={-1}
          aria-hidden
          className="sr-only"
        />
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem className="flex flex-wrap items-baseline justify-between gap-1.5">
              <FormLabel className="min-h-4.5">New password</FormLabel>
              <FormDescription className="text-detail leading-4.5">
                8 characters or more
              </FormDescription>
              <FormControl>
                <PasswordInput
                  {...field}
                  autoComplete="new-password"
                  enterKeyHint="go"
                  readOnly={isBusy || isSaved}
                  className={FIELD}
                />
              </FormControl>
              <FormMessage role="alert" className="text-row w-full" />
            </FormItem>
          )}
        />
        {errors.root && (
          <p role="alert" className="text-destructive text-row">
            {errors.root.message}
          </p>
        )}
        <Button
          type="submit"
          size="touch"
          disabled={isBusy}
          className={cn(
            "relative mt-1 h-auto min-h-12 w-full px-10 whitespace-normal",
            isBusy && "disabled:opacity-100",
          )}
        >
          {isBusy && <Spinner className="absolute left-3.5" />}
          {isSaved ? "Sign in" : "Save and sign in"}
        </Button>
      </form>
    </Form>
  );
}
