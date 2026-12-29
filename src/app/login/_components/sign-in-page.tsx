"use client";

import { useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AccountForm } from "~/components/account/account-form";
import { AccountPage } from "~/components/account/account-page";
import { openAccountPanel } from "~/components/account/account-panel-store";
import { HelloSignIn } from "~/components/account/hello-sign-in";
import { LINK } from "~/components/account/link-class";
import { openConversation } from "~/components/account/open-conversation";
import { ResetRequestForm } from "~/components/account/reset-request-form";
import { ResetSent } from "~/components/account/reset-sent";
import { useAccountPanel } from "~/components/account/use-account-panel";
import { useAccountRequest } from "~/components/account/use-account-request";
import { useHello } from "~/components/account/use-hello";
import {
  useForgotPassword,
  type ForgotStep,
} from "~/components/account/use-forgot-password";
import { cancelFirstMessage } from "~/lib/first-message";

const FORGOT_TITLES: Record<ForgotStep, string> = {
  email: "Forgot your password?",
  sent: "Check your email",
};

interface SignInPageProps {
  canResetPassword: boolean;
  /** See `getHelloOrigin`. */
  helloOrigin: string | null;
}

/** Signing in without a message to send. */
export function SignInPage({ canResetPassword, helloOrigin }: SignInPageProps) {
  useAccountPanel();
  const router = useRouter();
  const contentRef = useRef<HTMLDivElement>(null);
  const { isBusy, submit } = useAccountRequest(() => openConversation(router));
  const hello = useHello(helloOrigin);
  const forgot = useForgotPassword();
  const { step } = forgot;

  return (
    <AccountPage title={step ? FORGOT_TITLES[step] : "Sign in"}>
      <div ref={contentRef}>
        {step === null && (
          <HelloSignIn
            hello={hello}
            isDisabled={isBusy}
            onStart={() => {
              cancelFirstMessage();
              void hello.start({ mode: "sign_in", messageId: null });
            }}
          />
        )}
        {step === null && (
          <AccountForm
            mode="sign_in"
            submitLabel="Sign in"
            isBusy={isBusy || hello.isOpening}
            defaultLogin={forgot.login}
            onSubmit={(input) => {
              // Nobody pressed Send here, so it waits in the field
              cancelFirstMessage();
              hello.clearError();
              return submit("sign_in", input);
            }}
            onForgotPassword={canResetPassword ? forgot.start : undefined}
          />
        )}
        {step === "email" && (
          <ResetRequestForm
            defaultEmail={forgot.email}
            focusOn={forgot.focusOn}
            onEmailChange={forgot.setLogin}
            onSent={forgot.finish}
          />
        )}
        {step === "sent" && <ResetSent email={forgot.login} />}
        <div className="text-muted-foreground text-row mt-3 flex flex-wrap items-center gap-x-1.5">
          {step ? (
            <button
              type="button"
              onClick={() => {
                forgot.back();
                // This button goes away. On touch the keyboard stays down
                if (window.matchMedia("(pointer: fine)").matches) {
                  contentRef.current?.querySelector("input")?.focus();
                }
              }}
              className={LINK}
            >
              Back to sign in
            </button>
          ) : (
            <>
              New here?
              <Link
                href="/login?mode=register"
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey) return;
                  event.preventDefault();
                  openAccountPanel("register");
                }}
                className={LINK}
              >
                Create an account
              </Link>
            </>
          )}
        </div>
      </div>
    </AccountPage>
  );
}
