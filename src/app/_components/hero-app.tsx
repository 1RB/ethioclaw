import { LogoImage } from "~/components/core/logo-image";
import { cn } from "~/lib/utils";
import styles from "./hero-sky.module.css";

interface HeroAppProps {
  slug: string;
  name: string;
  /** What follows it and mustn't slip onto the next line. */
  after?: string;
}

export function HeroApp({ slug, name, after }: HeroAppProps) {
  return (
    <span className="whitespace-nowrap">
      <span
        className={cn(
          styles.paper,
          "bg-popover/80 inline-flex items-center gap-[0.32em] rounded-[0.5em] px-[0.45em] py-[0.3em] align-[-0.16em] leading-none font-medium",
        )}
      >
        <LogoImage
          slug={slug}
          width={48}
          height={48}
          loading="eager"
          className="size-[0.95em]"
        />
        {name}
      </span>
      {after}
    </span>
  );
}
