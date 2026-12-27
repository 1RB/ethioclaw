interface DoingTrailProps {
  /** What was done before, the last one at the end. */
  trail: string[];
  text: string;
}

/**
 * What the assistant does now, with what it did before on its way out below. It is
 * as high from the start, so that the page above doesn't move.
 */
export function DoingTrail({ trail, text }: DoingTrailProps) {
  return (
    <div className="min-h-24 space-y-2 text-center">
      <p
        key={text}
        className="text-name min-h-5 text-balance transition-[opacity,translate] duration-300 ease-out starting:translate-y-1 starting:opacity-0"
      >
        {text}
      </p>
      {trail
        .slice(-2)
        .reverse()
        .map((past, i) => (
          <p
            key={`${past}-${trail.length - i}`}
            aria-hidden
            className={
              i === 0
                ? "text-muted-foreground text-row truncate"
                : "text-muted-foreground text-row truncate opacity-50"
            }
          >
            {past}
          </p>
        ))}
    </div>
  );
}
