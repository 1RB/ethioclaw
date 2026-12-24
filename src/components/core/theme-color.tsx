"use client";

import { useEffect } from "react";
import { useTheme } from "next-themes";

/** Keeps the browser's bars in the colour of the theme chosen in the app. */
export function ThemeColor() {
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    const color = getComputedStyle(document.documentElement)
      .getPropertyValue("--background")
      .trim();
    document
      .querySelectorAll('meta[name="theme-color"]')
      .forEach((meta) => meta.setAttribute("content", color));
  }, [resolvedTheme]);

  return null;
}
