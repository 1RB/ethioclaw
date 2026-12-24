"use client";

import { useState } from "react";
import Link from "next/link";
import { EthioClawBrand } from "~/app/_components/ethioclaw-brand";
import { Button } from "~/components/ui/button";
import { RegisterForm } from "./register-form";
import { SignInForm } from "./sign-in-form";

interface LoginPageProps {
  initialMode: "login" | "register";
}

export function LoginPage({ initialMode }: LoginPageProps) {
  const [mode, setMode] = useState(initialMode);
  const registering = mode === "register";

  return (
    <div className="flex min-h-dvh flex-col px-5">
      <main className="mx-auto w-full max-w-sm flex-1 py-10 sm:py-20">
        <EthioClawBrand size="md" logoLink="/" className="min-h-11" />
        <h1 className="mt-8 text-2xl sm:text-3xl">
          {registering ? "Create your account" : "Sign in"}
        </h1>
        <div className="mt-8">
          {registering ? <RegisterForm /> : <SignInForm />}
        </div>
        <p className="text-muted-foreground mt-4 flex flex-wrap items-center gap-x-1.5 text-sm">
          {registering ? "Already have an account?" : "New to EthioClaw?"}
          <Button
            type="button"
            variant="link"
            className="text-foreground h-11 px-0 underline"
            onClick={() => setMode(registering ? "login" : "register")}
          >
            {registering ? "Sign in" : "Create an account"}
          </Button>
        </p>
      </main>
      <footer className="text-muted-foreground mx-auto flex w-full max-w-sm gap-6 pb-6 text-sm">
        <Link
          href="/privacy"
          className="hover:text-foreground flex h-11 items-center transition-colors"
        >
          Privacy
        </Link>
        <Link
          href="/terms"
          className="hover:text-foreground flex h-11 items-center transition-colors"
        >
          Terms
        </Link>
      </footer>
    </div>
  );
}
