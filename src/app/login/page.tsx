import { type Metadata } from "next";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { GuestConversation } from "./_components/guest-conversation";
import { SignInPage } from "./_components/sign-in-page";
import { getStarter } from "~/lib/starters";
import { auth } from "~/server/auth";
import { db } from "~/server/clients/db";
import { isEmailConfigured } from "~/server/email/is-email-configured";
import { ErrorDisplay } from "~/components/core/error-display";

interface PageProps {
  searchParams: Promise<{
    mode?: string | string[];
    /** A suggestion's key. It opens the account panel and never sends anything. */
    start?: string | string[];
  }>;
}

export async function generateMetadata({
  searchParams,
}: PageProps): Promise<Metadata> {
  const { mode } = await searchParams;
  return {
    title: mode === "register" ? "Message EthioClaw" : "Sign in",
  };
}

export default async function Page({ searchParams }: PageProps) {
  let session;
  try {
    session = await auth.api.getSession({ headers: await headers() });
  } catch {
    return (
      <div className="h-dvh">
        <ErrorDisplay
          message="We can't reach the server right now. Check your connection and try again."
          retryText="Try again"
          onRetry="refresh"
        />
      </div>
    );
  }

  if (session) {
    redirect("/dashboard");
  }

  let firstTime = false;
  try {
    const userCount = await db.user.count();
    firstTime = userCount === 0;
  } catch {
    // Non-fatal: without a count, default to signing in.
  }

  const { mode, start } = await searchParams;
  if (!firstTime && mode !== "register") {
    return <SignInPage canResetPassword={isEmailConfigured()} />;
  }

  return (
    <GuestConversation
      start={getStarter(typeof start === "string" ? start : null)?.key ?? null}
    />
  );
}
