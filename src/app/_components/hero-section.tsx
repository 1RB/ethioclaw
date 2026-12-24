import Link from "next/link";
import { Button } from "~/components/ui/button";
import { HomePreview } from "./home-preview/home-preview";

export function HeroSection() {
  return (
    <section className="mx-auto max-w-6xl px-5 pt-14 pb-20 md:px-8 md:pt-24 md:pb-28">
      <h1 className="max-w-3xl text-4xl text-balance sm:text-5xl lg:text-6xl">
        An assistant that does the work and checks with you first
      </h1>
      <p className="text-muted-foreground mt-6 max-w-2xl text-lg leading-relaxed">
        EthioClaw works across the apps you already use. It reads, plans and
        prepares by itself, then waits for your OK before it sends, changes or
        deletes anything.
      </p>
      <Button asChild size="lg" className="mt-8 h-12 px-6 text-base">
        <Link href="/login?mode=register">Create your assistant</Link>
      </Button>
      <HomePreview />
    </section>
  );
}
