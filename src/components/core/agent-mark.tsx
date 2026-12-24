import { cn } from "~/lib/utils";

const STROKES = ["M24 86 40 14", "M48 86 59 30", "M71 86 77 46"];

interface AgentMarkProps {
  size?: number;
  working?: boolean;
  className?: string;
}

/** The assistant's mark. The strokes ripple while it is working. */
export function AgentMark({
  size = 20,
  working = false,
  className,
}: AgentMarkProps) {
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
      {STROKES.map((d, i) => (
        <path
          key={d}
          d={d}
          style={
            working
              ? { animation: `agent-stroke 1.2s ease-in-out ${i * 0.16}s infinite` }
              : undefined
          }
        />
      ))}
    </svg>
  );
}
