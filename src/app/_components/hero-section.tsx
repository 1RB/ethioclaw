import Link from "next/link";
import { Button } from "~/components/ui/button";
import { ThreadPreview } from "./thread-preview/thread-preview";

export function HeroSection() {
  return (
    <section className="mx-auto grid max-w-6xl items-center gap-14 px-5 pt-14 pb-20 md:px-8 md:pt-20 md:pb-28 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
      <div>
        <h1 className="text-4xl text-balance sm:text-5xl lg:text-[3.5rem]">
          An assistant that does the work and checks with you first
        </h1>
        <p className="text-muted-foreground mt-6 max-w-xl text-lg leading-relaxed">
          Text it like you would text a person. EthioClaw reads, plans and
          prepares across the apps you already use, then asks before it sends,
          changes or deletes anything.
        </p>
        <Button asChild size="lg" className="mt-8 h-12 px-6 text-base">
          <Link href="/login?mode=register">Create your assistant</Link>
        </Button>
      </div>
      <ThreadPreview />
    </section>
  );
}
