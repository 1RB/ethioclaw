import { z } from "zod";

/** One value somewhere in the arguments, with the path that leads to it. */
export interface Leaf {
  key: string[];
  value: string;
  /** Only texts can change, and only where an edit can reach. */
  isEditable: boolean;
}

/** As deep as `approvalEdit` allows. */
const MAX_DEPTH = 10;

const list = z.array(z.unknown());
const record = z.record(z.unknown());

function toText(value: unknown): string {
  if (value === null || value === undefined) return "None";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "string") return value;
  return JSON.stringify(value);
}

export function flattenArguments(value: unknown, key: string[] = []): Leaf[] {
  if (key.length < MAX_DEPTH) {
    const items = list.safeParse(value);
    if (items.success && items.data.length > 0) {
      return items.data.flatMap((item, index) =>
        flattenArguments(item, [...key, String(index)]),
      );
    }
    const entries = record.safeParse(value);
    if (
      !items.success &&
      entries.success &&
      (key.length === 0 || Object.keys(entries.data).length > 0)
    ) {
      return Object.entries(entries.data).flatMap(([name, child]) =>
        flattenArguments(child, [...key, name]),
      );
    }
    if (items.success || entries.success) {
      return [{ key, value: "None", isEditable: false }];
    }
  }
  return [{ key, value: toText(value), isEditable: typeof value === "string" }];
}

/** "start_datetime" and "startDateTime" both read as words. */
export function humanizeKey(name: string): string {
  const words = name
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replaceAll("_", " ")
    .trim()
    .toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}
