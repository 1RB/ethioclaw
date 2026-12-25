import { type Metadata } from "next";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { GuestConversation } from "./_components/guest-conversation";
import { SignInPage } from "./_components/sign-in-page";
import { getStarter } from "~/lib/starters";
import { auth } from "~/server/auth";
import { db } from "~/server/clients/db";
import { isEmailConfigured } from "~/server/email/is-email-configured";
import { getHelloOrigin } from "~/server/hello/get-hello-origin";
import { ErrorDisplay } from "~/components/core/error-display";

interface PageProps {
  searchParams: Promise<{
    mode?: string | string[];
    /** A suggestion's key. It opens the account panel and never sends anything. */
    start?: string | string[];
    /** Why signing in with hello didn't work out. The page has its own words for it. */
    error?: string | string[];
  }>;
}

export async function generateMetadata({
  searchParams,
}: PageProps): Promise<Metadata> {
  const { mode } = await searchParams;
  return {
    // Absolute, or the name would be there twice
    title: mode === "register" ? { absolute: "Message claw.et" } : "Sign in",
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
          message="Can't reach the server. Check your connection and try again."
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

  const { mode, start, error } = await searchParams;
  if (!firstTime && mode !== "register") {
    return (
      <SignInPage
        canResetPassword={isEmailConfigured()}
        helloOrigin={getHelloOrigin()}
      />
    );
  }

  return (
    <GuestConversation
      start={getStarter(typeof start === "string" ? start : null)?.key ?? null}
      isBackFromHello={error !== undefined && getHelloOrigin() !== null}
    />
  );
}
