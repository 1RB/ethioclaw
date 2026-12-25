import { cn } from "~/lib/utils";
import { HeroCat } from "./hero-cat";

/** From the upper edge of the wide drawing, whose rows they are in. */
const WORDS = [
  { text: "Text me.", top: 0.1142 },
  { text: "I’ll claw it.", top: 0.2399 },
];

interface CatHeroProps {
  /** `h1` where it is the title of the page. */
  as?: "h1" | "h2" | "p";
  className?: string;
}

/**
 * "Text me. I'll claw it.", written inside the long cat. Give it the full width of
 * the page: the body runs off its left edge, however wide the screen is. The paws
 * hang over the lower edge, so what comes next leaves them some room. A phone gets
 * its own drawing, cut closer, so that the words stay big.
 *
 * `--drawing` is how wide the wide one is. Inside a `cat-gaze`, it looks towards the field in there that has the focus.
 */
export function CatHero({ as: Tag = "p", className }: CatHeroProps) {
  return (
    <Tag
      className={cn(
        "bg-brand @container relative z-1 block [overflow-x:clip] font-sans leading-none [--drawing:100cqw]",
        className,
      )}
    >
      <span className="sr-only">Text me. I&apos;ll claw it.</span>
      <HeroCat
        width={390}
        floor={262}
        scale={1.03}
        gap={58}
        headX={304}
        rumpX={176}
        text={{ x: 18, size: 45 }}
        gazeX={-2}
        className="block h-auto w-full @3xl:hidden"
      />
      <HeroCat
        width={1200}
        floor={408}
        scale={2.3}
        gap={22}
        headX={996}
        rumpX={366}
        gazeX={-1}
        className="mx-auto hidden h-auto w-(--drawing) @3xl:block"
      />
      {/* Not in the drawing: they begin where everything else on the page does.
          Sizes are in parts of the drawing, which is 1200 wide */}
      <span
        aria-hidden
        className="absolute inset-0 mx-auto hidden w-full max-w-[112rem] px-10 text-[calc(var(--drawing)*0.0933)] font-extrabold text-white @3xl:block"
      >
        {WORDS.map(({ text, top }) => (
          <span
            key={text}
            className="absolute"
            style={{ top: `calc(var(--drawing) * ${top})` }}
          >
            {text}
          </span>
        ))}
      </span>
    </Tag>
  );
}
