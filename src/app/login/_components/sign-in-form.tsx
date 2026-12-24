"use client";

import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { authClient } from "~/clients/auth/react";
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
import { PasswordInput } from "./password-input";
import { signInFormInput, type SignInFormInput } from "./sign-in-form.schema";

export function SignInForm() {
  const router = useRouter();
  const form = useForm<SignInFormInput>({
    resolver: zodResolver(signInFormInput),
    defaultValues: { username: "", password: "" },
  });
  const { errors, isSubmitting, isSubmitSuccessful } = form.formState;
  const busy = isSubmitting || isSubmitSuccessful;

  const handleSubmit = async ({ username, password }: SignInFormInput) => {
    try {
      const { error } = await authClient.signIn.username({ username, password });
      if (error) {
        form.setError("root", {
          message: error.message ?? "Sign in failed. Try again.",
        });
        return;
      }
      router.push("/dashboard");
    } catch {
      form.setError("root", {
        message: "We couldn't reach the server. Check your connection.",
      });
    }
  };

  return (
    <Form {...form}>
      <form
        noValidate
        className="space-y-5"
        onSubmit={(e) => void form.handleSubmit(handleSubmit)(e)}
      >
        <FormField
          control={form.control}
          name="username"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Username</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  className="h-11"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Password</FormLabel>
              <FormControl>
                <PasswordInput
                  {...field}
                  autoComplete="current-password"
                  className="h-11"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        {errors.root && (
          <p role="alert" className="text-destructive text-sm">
            {errors.root.message}
          </p>
        )}
        <Button type="submit" className="h-11 w-full" disabled={busy}>
          {busy && <Spinner />}
          Sign in
        </Button>
      </form>
    </Form>
  );
}
