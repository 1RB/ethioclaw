import { z } from "zod";

/**
 * The screens in the browser's history, as far as this app put them there. The
 * browser doesn't tell what a step back leads to, and the router drops whatever
 * is added to `history.state`.
 */
const screenHistory = z.object({
  paths: z.array(z.string()).min(1),
  index: z.number().int().min(0),
});
type ScreenHistory = z.infer<typeof screenHistory>;

const STORAGE_KEY = "ethioclaw:screens";

let current: ScreenHistory | null = null;

function readSaved(): ScreenHistory | null {
  try {
    const saved = screenHistory.safeParse(
      JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "null"),
    );
    return saved.success ? saved.data : null;
  } catch {
    return null;
  }
}

function save(next: ScreenHistory) {
  current = next;
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage can be full or turned off. Then this lasts until a reload
  }
}

/** Call it once the app has loaded. Only a reload goes on where it was. */
export function startScreenHistory(path: string) {
  const [entry] = performance.getEntriesByType("navigation");
  const isReload =
    entry instanceof PerformanceNavigationTiming && entry.type === "reload";
  const saved = isReload ? readSaved() : null;
  save(
    saved?.paths[saved.index] === path
      ? saved
      : { paths: [path], index: 0 },
  );
}

export type ScreenStep = "push" | "replace" | "pop";

export function recordScreen(path: string, step: ScreenStep) {
  const { paths, index } = current ?? { paths: [path], index: 0 };
  if (step === "push") {
    save({ paths: [...paths.slice(0, index + 1), path], index: index + 1 });
  } else if (step === "replace") {
    save({ paths: paths.map((p, i) => (i === index ? path : p)), index });
  } else if (paths[index - 1] === path) {
    save({ paths, index: index - 1 });
  } else if (paths[index + 1] === path) {
    save({ paths, index: index + 1 });
  } else {
    // Several steps at once, or somewhere this never saw
    const found = paths.lastIndexOf(path);
    save(found < 0 ? { paths: [path], index: 0 } : { paths, index: found });
  }
}

/** Where a step back leads, or null if that isn't one of our screens. */
export function getPreviousPath(): string | null {
  return current?.paths[current.index - 1] ?? null;
}
