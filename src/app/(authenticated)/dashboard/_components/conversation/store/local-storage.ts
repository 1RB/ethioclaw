import type { z } from "zod";
import { LOCAL_KEY_PREFIX } from "../contract";

/** Storage can be full or forbidden. What it holds is then only in memory. */
export function writeLocal(key: string, value: object): void {
  try {
    localStorage.setItem(LOCAL_KEY_PREFIX + key, JSON.stringify(value));
  } catch {
    // Kept in memory
  }
}

export function removeLocal(key: string): void {
  try {
    localStorage.removeItem(LOCAL_KEY_PREFIX + key);
  } catch {
    // Nothing was kept
  }
}

/** Everything stored under keys that start with `prefix`. Unreadable entries are left out. */
export function readLocal<T extends z.ZodTypeAny>(
  prefix: string,
  schema: T,
): Array<z.output<T>> {
  try {
    return Object.keys(localStorage)
      .filter((key) => key.startsWith(LOCAL_KEY_PREFIX + prefix))
      .flatMap((key) => {
        try {
          const parsed = schema.safeParse(
            JSON.parse(localStorage.getItem(key) ?? "null"),
          );
          return parsed.success ? [parsed.data as z.output<T>] : [];
        } catch {
          return [];
        }
      });
  } catch {
    return [];
  }
}
