import type { Metadata } from "next";
import Link from "next/link";
import { AccountPage } from "~/components/account/account-page";
import { Button } from "~/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <AccountPage title="This page isn't here" hasAccountLink>
      <p className="text-muted-foreground -mt-2 mb-6">
        The address may be wrong, or the page has moved.
      </p>
      <Button asChild size="touch">
        <Link href="/">Start page</Link>
      </Button>
    </AccountPage>
  );
}
