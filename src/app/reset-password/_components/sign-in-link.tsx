import Link from "next/link";
import { LINK } from "~/components/account/link-class";
import { cn } from "~/lib/utils";

export function SignInLink() {
  return (
    <Link href="/login" className={cn(LINK, "text-row mt-3")}>
      Back to sign in
    </Link>
  );
}
