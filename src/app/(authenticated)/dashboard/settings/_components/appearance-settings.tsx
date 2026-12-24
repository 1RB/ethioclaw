"use client";

import { useTheme } from "next-themes";
import { Tabs, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { SettingsSection } from "./settings-section";

const THEMES = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
] as const;

export function AppearanceSettings() {
  const { theme = "system", setTheme } = useTheme();

  return (
    <SettingsSection
      title="Appearance"
      description="System follows your device. This is saved on this device only."
    >
      <Tabs value={theme} onValueChange={setTheme}>
        <TabsList
          aria-label="Appearance"
          className="h-12.5! w-full p-0.5! pointer-fine:h-10!"
        >
          {THEMES.map(({ value, label }) => (
            <TabsTrigger
              key={value}
              value={value}
              className="px-[min(0.5rem,1vw)]"
            >
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </SettingsSection>
  );
}
