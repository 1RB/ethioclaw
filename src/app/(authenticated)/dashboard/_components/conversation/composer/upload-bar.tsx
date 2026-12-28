interface UploadBarProps {
  /** From 0 to 1. */
  progress: number;
}

/** How far a file is. The line under it says the same in words, where there is one. */
export function UploadBar({ progress }: UploadBarProps) {
  return (
    <span
      aria-hidden
      className="block h-1 overflow-hidden rounded-full bg-current/20"
    >
      <span
        style={{ transform: `scaleX(${progress})` }}
        className="block h-full origin-left rounded-full bg-current transition-transform duration-300 ease-out"
      />
    </span>
  );
}
