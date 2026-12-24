"use client";

import Image from "next/image";
import { Mic } from "lucide-react";
import type { UIMessage } from "@ai-sdk/react";
import { z } from "zod";
import { CopyButton } from "./copy-button";

const imagePart = z.object({
  type: z.literal("image"),
  image: z.string().regex(/^(https?:|data:image\/)/i),
});
const audioPart = z.object({ type: z.literal("audio") });

export function UserMessage({ message }: { message: UIMessage }) {
  const text = message.parts
    .flatMap((part) => (part.type === "text" ? [part.text] : []))
    .join("\n");
  const images = message.parts.flatMap((part) => {
    const parsed = imagePart.safeParse(part);
    return parsed.success ? [parsed.data.image] : [];
  });
  const hasAudio = message.parts.some(
    (part) => audioPart.safeParse(part).success,
  );

  return (
    <div className="group flex flex-col items-end gap-1">
      {images.length > 0 && (
        <div className="flex max-w-[85%] flex-wrap justify-end gap-2">
          {images.map((src, i) => (
            <Image
              key={i}
              src={src}
              alt="Image you sent"
              width={512}
              height={512}
              unoptimized
              className="h-auto max-h-64 w-auto max-w-full rounded-xl"
            />
          ))}
        </div>
      )}
      {(text || hasAudio) && (
        <div className="flex w-full flex-col items-end gap-1 md:flex-row-reverse">
          <div className="bg-secondary max-w-[85%] rounded-2xl px-4 py-2.5 text-base leading-relaxed">
            {text && (
              <p className="[overflow-wrap:anywhere] whitespace-pre-wrap">
                {text}
              </p>
            )}
            {hasAudio && (
              <p className="text-muted-foreground flex items-center gap-1.5 text-sm">
                <Mic className="size-4" />
                Voice message
              </p>
            )}
          </div>
          {text && (
            <CopyButton
              text={text}
              label="Copy your message"
              className="transition-opacity focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100"
            />
          )}
        </div>
      )}
    </div>
  );
}
