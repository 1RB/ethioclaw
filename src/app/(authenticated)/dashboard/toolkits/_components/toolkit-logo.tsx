"use client";

import { useState } from "react";

interface ToolkitLogoProps {
  name: string;
  logo: string;
}

export function ToolkitLogo({ name, logo }: ToolkitLogoProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !logo) {
    return (
      <span
        aria-hidden
        className="bg-muted text-muted-foreground text-row rounded-control flex size-10 shrink-0 items-center justify-center font-medium"
      >
        {name.charAt(0).toUpperCase()}
      </span>
    );
  }

  return (
    // Many logos are black, so dark mode keeps a light tile behind them.
    <span className="bg-muted dark:bg-foreground rounded-control flex size-10 shrink-0 items-center justify-center">
      {/* eslint-disable-next-line @next/next/no-img-element -- external SVG from logos.composio.dev */}
      <img
        src={logo}
        alt=""
        width={24}
        height={24}
        loading="lazy"
        decoding="async"
        className="size-6 object-contain"
        onError={() => setFailed(true)}
        draggable={false}
      />
    </span>
  );
}
