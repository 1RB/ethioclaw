import { useId, type Ref } from "react";
import { cn } from "~/lib/utils";
import styles from "./ethioclaw-logo.module.css";

interface EthioClawLogoProps {
  size?: number;
  className?: string;
  /** What closes when it blinks. */
  blinkRef?: Ref<SVGGElement>;
}

/**
 * The mark of EthioClaw, in parts that can move: at rest they add up to
 * `ETHIOCLAW_MARK`. The assistant itself is `AssistantFace`.
 */
export function EthioClawLogo({
  size = 40,
  className,
  blinkRef,
}: EthioClawLogoProps) {
  const id = useId();

  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      aria-hidden
      className={cn("shrink-0", styles.logo, className)}
    >
      <mask
        id={id}
        maskUnits="userSpaceOnUse"
        x={-10}
        y={-20}
        width={120}
        height={120}
      >
        <g fill="#fff" stroke="#fff" strokeWidth={4} strokeLinejoin="round">
          <path d="M6 25H94C94 56 75 77 50 77S6 56 6 25Z" />
          <path d="M6 25C6 5 25 -8 50 -8S94 5 94 25Z" className={styles.lid} />
        </g>
        <rect
          x={44}
          y={6}
          width={29}
          height={45.5}
          rx={14.5}
          fill="#000"
          className={styles.pupil}
        />
      </mask>
      <g ref={blinkRef} style={{ transformOrigin: "50px 56px" }}>
        <g className={styles.eye}>
          <rect
            x={-10}
            y={-20}
            width={120}
            height={120}
            fill="currentColor"
            mask={`url(#${id})`}
          />
        </g>
      </g>
    </svg>
  );
}
