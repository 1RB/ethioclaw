import { ETHIOCLAW_MARK } from "~/lib/ethioclaw-mark";
import { cn } from "~/lib/utils";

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
      fill="currentColor"
      stroke="currentColor"
      strokeWidth={4}
      strokeLinejoin="round"
      aria-hidden
      className={cn("shrink-0", className)}
    >
      <path d={ETHIOCLAW_MARK} />
    </svg>
  );
}
