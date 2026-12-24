import { type Metadata } from "next";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { LoginPage } from "./_components/login-page";
import { auth } from "~/server/auth";
import { db } from "~/server/clients/db";
import { ErrorDisplay } from "~/components/core/error-display";

export const metadata: Metadata = { title: "Sign in" };

interface PageProps {
  searchParams: Promise<{ mode?: string | string[] }>;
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

  const { mode } = await searchParams;

  return (
    <LoginPage
      initialMode={firstTime || mode === "register" ? "register" : "login"}
    />
  );
}
