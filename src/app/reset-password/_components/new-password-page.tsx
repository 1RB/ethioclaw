"use client";

import { useEffect, useState } from "react";
import { AccountPage } from "~/components/account/account-page";
import { ResetRequestForm } from "~/components/account/reset-request-form";
import { ResetSent } from "~/components/account/reset-sent";
import type { ResetLink } from "../find-reset-link";
import { NewPasswordForm } from "./new-password-form";
import { SignInLink } from "./sign-in-link";

interface NewPasswordPageProps {
  link: ResetLink | null;
  hadToken: boolean;
  canResetPassword: boolean;
}

/** Where the link in the email leads. */
export function NewPasswordPage({
  link,
  hadToken,
  canResetPassword,
}: NewPasswordPageProps) {
  const [step, setStep] = useState<"password" | "email" | "sent">(
    link ? "password" : "email",
  );
  const [email, setEmail] = useState(link?.email ?? "");

  // Out of the history and of what a copied address gives away. Only once the
  // router watches the history, or Back to this page would show nothing new
  useEffect(
    () =>
      queueMicrotask(() =>
        window.history.replaceState(null, "", "/reset-password"),
      ),
    [],
  );

  if (link && step === "password") {
    return (
      <AccountPage title="Choose a new password">
        <p className="text-muted-foreground -mt-4 mb-5 break-words">
          For {link.email}
        </p>
        <NewPasswordForm link={link} onInvalidLink={() => setStep("email")} />
      </AccountPage>
    );
  }

  if (step === "sent") {
    return (
      <AccountPage title="Check your email">
        <ResetSent email={email} />
        <SignInLink />
      </AccountPage>
    );
  }

  const isOver = hadToken
    ? "This link has expired or was used. Each one works once, for 1 hour."
    : null;

  if (!canResetPassword) {
    return (
      <AccountPage title="Reset your password">
        <div className="-mt-2 space-y-3">
          {isOver && <p>{isOver}</p>}
          <p>Resetting a password by email isn&rsquo;t available here.</p>
        </div>
        <SignInLink />
      </AccountPage>
    );
  }

  return (
    <AccountPage title="Get a new link">
      <p role={link ? "alert" : undefined} className="-mt-2 mb-5">
        {isOver ?? "Open the link in your email again, or get a new one."}
      </p>
      <ResetRequestForm
        defaultEmail={email}
        onEmailChange={setEmail}
        onSent={() => setStep("sent")}
      />
      <SignInLink />
    </AccountPage>
  );
}
