import Link from "next/link";
import { Button } from "~/components/ui/button";

export function FinalCtaSection() {
  return (
    <section className="border-border border-t">
      <div className="mx-auto flex max-w-6xl flex-col items-start gap-8 px-5 py-20 md:flex-row md:items-center md:justify-between md:px-8 md:py-24">
        <div>
          <h2 className="text-3xl md:text-4xl">Set it up in the browser</h2>
          <p className="text-muted-foreground mt-3">
            Create an account, name your assistant and connect an app.
          </p>
        </div>
        <Button asChild size="lg" className="h-12 px-6 text-base">
          <Link href="/login?mode=register">Create your assistant</Link>
        </Button>
      </div>
    </section>
  );
}
