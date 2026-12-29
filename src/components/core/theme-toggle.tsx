"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "~/components/ui/button";
import { useChangeTheme } from "./use-change-theme";

export function ThemeToggle() {
  const { resolvedTheme } = useTheme();
  const changeTheme = useChangeTheme();

  return (
    <Button
      variant="ghost"
      size="icon-touch"
      className="hover:bg-foreground/7 dark:hover:bg-foreground/7 rounded-full"
      onClick={() => changeTheme(resolvedTheme === "dark" ? "light" : "dark")}
    >
      <Sun
        aria-hidden
        className="size-4 scale-100 rotate-0 transition-[scale,rotate] dark:scale-0 dark:-rotate-90"
      />
      <Moon
        aria-hidden
        className="absolute size-4 scale-0 rotate-90 transition-[scale,rotate] dark:scale-100 dark:rotate-0"
      />
      <span className="sr-only dark:hidden">Use dark theme</span>
      <span className="sr-only not-dark:hidden">Use light theme</span>
    </Button>
  );
}
