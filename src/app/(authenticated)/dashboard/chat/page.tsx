import { redirect } from "next/navigation";

interface PageProps {
  searchParams: Promise<{ m?: string | string[] }>;
}

/** The conversation moved to /dashboard. Old links and bookmarks still work. */
export default async function Page({ searchParams }: PageProps) {
  const { m } = await searchParams;
  redirect(
    typeof m === "string"
      ? `/dashboard?m=${encodeURIComponent(m)}`
      : "/dashboard",
  );
}
