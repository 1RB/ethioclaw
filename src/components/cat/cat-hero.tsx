import { cn } from "~/lib/utils";
import { HeroCat } from "./hero-cat";

interface CatHeroProps {
  /** `h1` where it is the title of the page. */
  as?: "h1" | "h2" | "p";
  className?: string;
}

/**
 * "Text me. I'll claw it.", written inside the long cat. Give it the full width of
 * the page: the body runs off both edges, however wide the screen is. A phone
 * gets its own drawing, cut closer, so that the words stay big.
 */
export function CatHero({ as: Tag = "p", className }: CatHeroProps) {
  return (
    <Tag
      className={cn(
        "bg-brand @container block overflow-hidden font-sans leading-none",
        className,
      )}
    >
      <span className="sr-only">Text me. I&apos;ll claw it.</span>
      <HeroCat
        width={1400}
        height={610}
        x={24}
        y={136}
        rowHeight={230}
        rows={2}
        end={1244}
        scale={2.04}
        className="block h-auto w-full overflow-visible @3xl:hidden"
      >
        <text x={420} y={296}>
          Text me.
        </text>
        <text x={420} y={526}>
          I’ll claw it.
        </text>
      </HeroCat>
      <HeroCat
        width={1600}
        height={584}
        x={86}
        y={124}
        rowHeight={230}
        rows={2}
        end={1322}
        scale={2.04}
        className="mx-auto hidden h-auto w-full max-w-[100rem] overflow-visible @3xl:block"
      >
        <text x={484} y={284}>
          Text me.
        </text>
        <text x={484} y={514}>
          I’ll claw it.
        </text>
      </HeroCat>
    </Tag>
  );
}
