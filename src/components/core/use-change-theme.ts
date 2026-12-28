import { flushSync } from "react-dom";
import { useTheme } from "next-themes";

/**
 * Changes the theme with the page fading from one to the other, see
 * `::view-transition` in globals.css. Browsers without that just change it.
 */
export function useChangeTheme(): (theme: string) => void {
  const { setTheme } = useTheme();

  return (theme) => {
    if (
      typeof document.startViewTransition !== "function" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setTheme(theme);
      return;
    }
    document.startViewTransition(() => flushSync(() => setTheme(theme)));
  };
}
