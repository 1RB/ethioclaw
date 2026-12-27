import { z } from "zod";

/** Such as "482 913", "G-482913" or "K7QX2P". */
const CODE =
  /(?<![\w-])(?=[A-Z\d -]*\d)(?:[A-Z]{1,3}-)?(?:\d{3}[ -]\d{3}|[A-Z\d]{4,8})(?![\w-])/g;
const SENDER_KEY = /^(from|sender)_?(email|address)?$/i;
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const MAX_DEPTH = 15;

const record = z.record(z.unknown());
const list = z.array(z.unknown());
const header = z.object({ name: z.string(), value: z.string() });

export interface FoundCode {
  /** As it is written. */
  code: string;
  /** The address of who sent the message it is in, or null if nothing says so. */
  sender: string | null;
}

/** In `"Shop <a@shop.example>" <b@bank.example>` only the last one is true. */
function getAddress(value: unknown): string | null {
  const text = JSON.stringify(value) ?? "";
  const bracketed = [...text.matchAll(/<([^<>\s]+@[^<>\s]+)>/g)].at(-1)?.[1];
  if (bracketed) return bracketed;
  const found = text.match(EMAIL) ?? [];
  return found.length === 1 ? (found[0] ?? null) : null;
}

function findSender(message: Record<string, unknown>): string | null {
  for (const [key, value] of Object.entries(message)) {
    const address = SENDER_KEY.test(key) ? getAddress(value) : null;
    if (address) return address;
  }
  const inner = record.safeParse(message.payload).data ?? message;
  const from = (list.safeParse(inner.headers).data ?? [])
    .flatMap((item) => header.safeParse(item).data ?? [])
    .find(({ name }) => /^from$/i.test(name));
  return from ? getAddress(from.value) : null;
}

function parseNested(text: string): unknown {
  if (!/^\s*[[{]/.test(text)) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

/** The codes in what an app returned, each with who sent the message around it. */
export function* findCodes(
  value: unknown,
  sender: string | null = null,
  depth = 0,
): Generator<FoundCode> {
  if (depth > MAX_DEPTH) return;
  if (typeof value === "number") {
    yield* findCodes(String(value), sender, depth + 1);
  } else if (typeof value === "string") {
    const nested = parseNested(value);
    if (nested !== null) {
      yield* findCodes(nested, sender, depth + 1);
      return;
    }
    for (const [code] of value.matchAll(CODE)) yield { code, sender };
  } else if (Array.isArray(value)) {
    for (const item of value) yield* findCodes(item, sender, depth + 1);
  } else {
    const message = record.safeParse(value).data;
    if (!message) return;
    const own = findSender(message) ?? sender;
    for (const item of Object.values(message)) {
      yield* findCodes(item, own, depth + 1);
    }
  }
}
