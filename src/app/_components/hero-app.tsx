import { LogoImage } from "~/components/core/logo-image";
import { cn } from "~/lib/utils";
import styles from "./hero-sky.module.css";

interface HeroAppProps {
  /** The first one is what a screen reader hears. */
  apps: readonly { slug: string; name: string }[];
  shown: number;
  /** What follows it and mustn't slip onto the next line. */
  after?: string;
}

/** It is as wide as the longest name, so the sentence stays still. */
export function HeroApp({ apps, shown, after }: HeroAppProps) {
  const before = (shown + apps.length - 1) % apps.length;

  return (
    <span className="whitespace-nowrap">
      <span className="sr-only">{apps[0]?.name}</span>
      <span
        aria-hidden
        className={cn(
          styles.paper,
          "bg-popover/80 inline-grid justify-items-center overflow-clip rounded-[0.5em] px-[0.45em] align-[-0.16em] leading-none font-medium",
        )}
      >
        {apps.map(({ slug, name }, index) => (
          <span
            key={slug}
            className={cn(
              "col-start-1 row-start-1 inline-flex items-center gap-[0.32em] py-[0.3em] transition-[opacity,translate] duration-700 ease-in-out",
              index !== shown && "opacity-0",
              index !== shown &&
                (index === before ? "-translate-y-full" : "translate-y-full"),
            )}
          >
            <LogoImage
              slug={slug}
              width={48}
              height={48}
              loading="eager"
              className="size-[0.95em] dark:invert-0"
            />
            {name}
          </span>
        ))}
      </span>
      {after}
    </span>
  );
}
