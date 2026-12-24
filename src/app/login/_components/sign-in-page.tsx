"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { EthioClawBrand } from "~/app/_components/ethioclaw-brand";
import { AccountForm } from "~/components/account/account-form";
import { openConversation } from "~/components/account/open-conversation";
import { useAccountRequest } from "~/components/account/use-account-request";
import { cancelFirstMessage } from "~/lib/first-message";

/** Signing in without a message to send. */
export function SignInPage() {
  const router = useRouter();
  const { isBusy, submit } = useAccountRequest(() => openConversation(router));

  return (
    <div className="flex min-h-dvh flex-col px-5">
      <main className="mx-auto w-full max-w-sm flex-1 py-6 sm:py-20">
        <EthioClawBrand size="md" logoLink="/" className="min-h-11" />
        <h1 className="mt-6 mb-6 text-2xl sm:text-3xl">Sign in</h1>
        <AccountForm
          mode="sign_in"
          submitLabel="Sign in"
          isBusy={isBusy}
          onSubmit={(input) => {
            // Nobody pressed Send here, so it waits in the field
            cancelFirstMessage();
            return submit("sign_in", input);
          }}
        />
        <p className="text-muted-foreground text-row mt-3 flex flex-wrap items-center gap-x-1.5">
          New to EthioClaw?
          <Link
            href="/login?mode=register"
            className="text-foreground focus-visible:ring-ring flex h-11 items-center rounded-sm font-medium underline underline-offset-2 outline-none focus-visible:ring-2"
          >
            Start here
          </Link>
        </p>
      </main>
      <footer className="text-muted-foreground text-row mx-auto flex w-full max-w-sm gap-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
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
