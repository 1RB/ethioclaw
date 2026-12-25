import { cn } from "~/lib/utils";
import { CAT } from "./cat-shapes";

interface CatAvatarProps {
  /** In px. */
  size?: number;
  className?: string;
}

/**
 * The cat's face in a round picture, the same in light and dark. All of it is
 * inside the circle: on a dark page, a body that runs out would eat into it.
 */
export function CatAvatar({ size = 36, className }: CatAvatarProps) {
  return (
    <span
      aria-hidden
      className={cn(
        "bg-brand text-brand-foreground block shrink-0 overflow-hidden rounded-full",
        className,
      )}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 100 100" fill="currentColor" className="size-full">
        <g transform="translate(17.5 36) scale(0.445)">
          <path d={CAT.face} />
          <path d={CAT.earLeft} />
          <path d={CAT.earRight} />
          <g fill="#FFFFFF">
            <path d={CAT.restingEyes} />
            <path d={CAT.fang} />
          </g>
        </g>
      </svg>
    </span>
  );
}
