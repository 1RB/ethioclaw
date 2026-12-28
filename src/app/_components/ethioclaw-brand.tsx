"use client";

import { useRef, type PointerEvent } from "react";
import Link from "next/link";
import { cn } from "~/lib/utils";
import { EthioClawLogo } from "./ethioclaw-logo";

interface EthioClawBrandProps {
  size?: "sm" | "md" | "lg";
  logoLink?: string;
  className?: string;
}

const SIZES = {
  sm: { logo: 22, text: "text-base" },
  md: { logo: 27, text: "text-lg" },
  lg: { logo: 40, text: "text-2xl" },
} as const;

const BLINK: Keyframe[] = [
  { transform: "none", easing: "ease-in" },
  { transform: "scaleY(0.08)", offset: 0.4, easing: "ease-out" },
  { transform: "none" },
];

function toLook(distance: number): string {
  return Math.max(-1, Math.min(1, distance)).toFixed(2);
}

/** Its eye opens under a pointer and follows it, and blinks when it is pressed. */
export function EthioClawBrand({
  size = "md",
  logoLink,
  className,
}: EthioClawBrandProps) {
  const { logo, text } = SIZES[size];
  const eye = useRef<SVGGElement>(null);
  const classes = cn("group/brand inline-flex items-center gap-2", className);

  const look = ({
    currentTarget,
    clientX,
    clientY,
  }: PointerEvent<HTMLElement>) => {
    const svg = eye.current?.ownerSVGElement;
    if (!svg) return;
    const { left, top, width, height } = svg.getBoundingClientRect();
    const { style } = currentTarget;
    style.setProperty("--look-x", toLook((clientX - left - width / 2) / width));
    style.setProperty(
      "--look-y",
      toLook((clientY - top - height / 2) / height),
    );
  };

  const blink = () => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    eye.current?.animate(BLINK, 300);
  };

  const content = (
    <>
      <EthioClawLogo size={logo} blinkRef={eye} />
      <span className={cn("leading-none font-semibold tracking-tight", text)}>
        EthioClaw
      </span>
    </>
  );

  return logoLink ? (
    <Link
      href={logoLink}
      className={classes}
      onPointerMove={look}
      onPointerDown={blink}
    >
      {content}
    </Link>
  ) : (
    <div className={classes} onPointerMove={look} onPointerDown={blink}>
      {content}
    </div>
  );
}
