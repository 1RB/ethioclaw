import Link from "next/link";

export function SignInLink() {
  return (
    <Link
      href="/login"
      className="text-row focus-visible:ring-ring mt-3 flex h-11 w-fit items-center rounded-sm font-medium underline underline-offset-2 outline-none focus-visible:ring-2"
    >
      Back to sign in
    </Link>
  );
}
