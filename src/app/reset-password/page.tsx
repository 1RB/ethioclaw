import { type Metadata } from "next";
import { AccountPageError } from "~/components/account/account-page-error";
import { isEmailConfigured } from "~/server/email/is-email-configured";
import { NewPasswordPage } from "./_components/new-password-page";
import { findResetLink, type ResetLink } from "./find-reset-link";

export const metadata: Metadata = {
  title: "Choose a new password",
  robots: { index: false, follow: false },
  // The address has the token until the page has read it
  referrer: "same-origin",
};

interface PageProps {
  searchParams: Promise<{ token?: string | string[] }>;
}

export default async function Page({ searchParams }: PageProps) {
  const { token } = await searchParams;
  let link: ResetLink | null = null;
  try {
    if (typeof token === "string" && token) link = await findResetLink(token);
  } catch {
    return <AccountPageError title="We can't check this link right now" />;
  }

  return (
    <NewPasswordPage
      link={link}
      hadToken={!!token}
      canResetPassword={isEmailConfigured()}
    />
  );
}
