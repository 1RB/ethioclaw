import { cn } from "~/lib/utils";

const STROKES = ["M24 86 40 14", "M48 86 59 30", "M71 86 77 46"];

interface EthioClawLogoProps {
  size?: number;
  className?: string;
}

/** The mark of EthioClaw. The assistant itself is `AssistantFace`. */
export function EthioClawLogo({ size = 40, className }: EthioClawLogoProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={9}
      strokeLinecap="round"
      aria-hidden
      className={cn("shrink-0", className)}
    >
      {STROKES.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
