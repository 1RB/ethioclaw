import Image from "next/image";
import { cn } from "~/lib/utils";

interface AssistantFaceProps {
  size?: number;
  isWorking?: boolean;
  className?: string;
}

/** The assistant itself. It blinks while it is working. */
export function AssistantFace({
  size = 40,
  isWorking = false,
  className,
}: AssistantFaceProps) {
  return (
    <span
      aria-hidden
      style={{ width: size, height: size }}
      className={cn("relative block shrink-0 rounded-full", className)}
    >
      <Image
        src="/assistant.webp"
        alt=""
        width={size}
        height={size}
        priority
        unoptimized
        className="size-full rounded-full"
      />
      {isWorking && (
        <Image
          src="/assistant-blink.webp"
          alt=""
          width={size}
          height={size}
          priority
          unoptimized
          className="animate-blink absolute inset-0 size-full rounded-full"
        />
      )}
    </span>
  );
}
