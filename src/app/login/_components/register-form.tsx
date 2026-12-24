"use client";

import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { authClient } from "~/clients/auth/react";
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
import { PasswordInput } from "./password-input";
import {
  registerFormInput,
  type RegisterFormInput,
} from "./register-form.schema";

/** Finds the field a server error belongs to, so it can be shown there. */
function getErrorField(code: string | undefined) {
  if (code?.startsWith("USERNAME_") || code === "INVALID_USERNAME") {
    return "username";
  }
  if (code?.startsWith("USER_ALREADY_EXISTS") || code === "INVALID_EMAIL") {
    return "email";
  }
  return code?.startsWith("PASSWORD_") ? "password" : "root";
}

export function RegisterForm() {
  const router = useRouter();
  const form = useForm<RegisterFormInput>({
    resolver: zodResolver(registerFormInput),
    defaultValues: { name: "", email: "", username: "", password: "" },
  });
  const { errors, isSubmitting, isSubmitSuccessful } = form.formState;
  const busy = isSubmitting || isSubmitSuccessful;

  const handleSubmit = async (values: RegisterFormInput) => {
    try {
      const { error } = await authClient.signUp.email(values);
      if (error) {
        form.setError(getErrorField(error.code), {
          message: error.message ?? "Your account wasn't created. Try again.",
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
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <FormControl>
                <Input {...field} autoComplete="name" className="h-11" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  type="email"
                  autoComplete="email"
                  className="h-11"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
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
                  maxLength={30}
                  className="h-11"
                />
              </FormControl>
              <FormDescription>You sign in with this.</FormDescription>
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
                  autoComplete="new-password"
                  className="h-11"
                />
              </FormControl>
              <FormDescription>At least 8 characters.</FormDescription>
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
          Create account
        </Button>
      </form>
    </Form>
  );
}
