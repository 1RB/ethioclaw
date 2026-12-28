import moment from "moment";
import { useHydrated } from "~/components/core/use-hydrated";
import { useClock } from "../today/use-clock";

type Sky = "dawn" | "day" | "dusk" | "night";

/** The light behind the panels, by the clock of the device. Midday on the server. */
export function useSky(): Sky {
  const isHydrated = useHydrated();
  const now = useClock(0);
  if (!isHydrated || now === 0) return "day";
  const hour = moment(now).hour();
  if (hour >= 5 && hour < 9) return "dawn";
  if (hour >= 9 && hour < 17) return "day";
  if (hour >= 17 && hour < 20) return "dusk";
  return "night";
}
