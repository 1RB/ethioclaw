"use client";

import { useState } from "react";
import Image from "next/image";
import { cn } from "~/lib/utils";

const MONOCHROME_LOGOS = new Set(["github", "notion", "linear"]);

interface LogoImageProps {
  slug: string;
  alt?: string;
  width?: number;
  height?: number;
  className?: string;
  style?: React.CSSProperties;
  priority?: boolean;
  loading?: "eager" | "lazy";
  decoding?: "sync" | "async";
}

/** An app's logo, or its first letter if there is no picture. */
export function LogoImage({
  slug,
  alt = "",
  width = 24,
  height = 24,
  className,
  style,
  priority,
  loading,
  decoding,
}: LogoImageProps) {
  const [failedSlug, setFailedSlug] = useState<string | null>(null);

  if (failedSlug === slug) {
    return (
      <span
        role={alt ? "img" : undefined}
        aria-label={alt || undefined}
        aria-hidden={alt ? undefined : true}
        className={cn(
          "bg-muted text-muted-foreground inline-flex items-center justify-center rounded-sm leading-none font-medium",
          className,
        )}
        style={{ width, height, fontSize: height * 0.6, ...style }}
      >
        {(alt || slug).charAt(0).toUpperCase()}
      </span>
    );
  }

  return (
    <Image
      src={`/images/logos/${slug}.svg`}
      alt={alt}
      width={width}
      height={height}
      className={cn(MONOCHROME_LOGOS.has(slug) && "dark:invert", className)}
      style={style}
      priority={priority}
      loading={loading}
      decoding={decoding}
      onError={() => setFailedSlug(slug)}
    />
  );
}
