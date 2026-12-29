"use client";

import { useTheme } from "next-themes";
import { useChangeTheme } from "~/components/core/use-change-theme";
import { Label } from "~/components/ui/label";
import { RadioGroup, RadioGroupItem } from "~/components/ui/radio-group";
import { ThemePicture } from "./theme-picture";

const THEMES = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
] as const;

export function AppearanceSettings() {
  const { theme = "system" } = useTheme();
  const changeTheme = useChangeTheme();

  return (
    <RadioGroup
      aria-label="Appearance"
      value={theme}
      onValueChange={changeTheme}
      className="grid grid-cols-3 gap-2 sm:gap-3"
    >
      {THEMES.map(({ value, label }) => (
        <Label
          key={value}
          className="press raised rounded-panel has-data-[state=checked]:outline-primary flex cursor-pointer flex-col items-stretch gap-0 p-2 [--press-scale:0.98] has-data-[state=checked]:outline-2 has-data-[state=checked]:-outline-offset-2"
        >
          <ThemePicture theme={value} />
          <span className="text-row flex min-h-9 items-center gap-2 px-1 pt-1 leading-normal">
            <RadioGroupItem value={value} />
            {label}
          </span>
        </Label>
      ))}
    </RadioGroup>
  );
}
