import { cn } from "~/lib/utils";

interface ThemePictureProps {
  /** A picture of both, side by side, is for the device's own choice. */
  theme: "light" | "dark" | "system";
}

const HALF = "relative flex-1 overflow-hidden";
const SKIES = {
  light: "theme-picture-light",
  dark: "theme-picture-dark",
};

/** The thread in small, as it looks in a theme. */
export function ThemePicture({ theme }: ThemePictureProps) {
  const halves = theme === "system" ? (["light", "dark"] as const) : [theme];

  return (
    <span
      aria-hidden
      className="border-border flex aspect-4/3 w-full overflow-hidden rounded-xl border"
    >
      {halves.map((half) => (
        <span key={half} className={cn(SKIES[half], HALF)}>
          <span className="absolute top-[24%] left-3 h-[14%] w-[46%] rounded-full bg-(--air-bubble)" />
          <span className="bg-bubble-me absolute top-[46%] right-3 h-[14%] w-[38%] rounded-full" />
          <span className="absolute top-[68%] left-3 h-[14%] w-[56%] rounded-full bg-(--air-bubble)" />
        </span>
      ))}
    </span>
  );
}
