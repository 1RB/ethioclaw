import { z } from "zod";
import type { Prisma } from "~/generated/prisma/client";
import type { JsonValue, ToolResultOutput } from "../types";

// Lone surrogates in strings produce invalid JSON when serialized for the Anthropic API.
// This can happen when external tool results (e.g. from Composio) contain malformed Unicode.
const LONE_SURROGATE_RE =
  /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;

function sanitizeString(str: string): string {
  return str.replace(LONE_SURROGATE_RE, "\uFFFD");
}

function deepSanitize<T>(value: T): T {
  if (typeof value === "string") {
    return sanitizeString(value) as T;
  }
  if (Array.isArray(value)) {
    return value.map(deepSanitize) as T;
  }
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = deepSanitize(v);
    }
    return out as T;
  }
  return value;
}

export const plainRecordSchema = z.record(z.unknown());

export const jsonValueSchema: z.ZodType<JsonValue> = z.lazy(() =>
  z.union([
    z.null(),
    z.string(),
    z.number(),
    z.boolean(),
    z.array(jsonValueSchema),
    z.record(jsonValueSchema),
  ]),
);

export { sanitizeString, deepSanitize };

export function toJsonValue(value: unknown): JsonValue {
  const parsed = jsonValueSchema.safeParse(value ?? {});
  return parsed.success ? deepSanitize(parsed.data) : {};
}

export function toToolResultOutput(value: unknown): ToolResultOutput {
  return { type: "json", value: toJsonValue(value) };
}

export function toPlainRecord(value: unknown): Record<string, unknown> {
  const raw: unknown = JSON.parse(JSON.stringify(value ?? {}));
  return plainRecordSchema.parse(raw);
}

export function toPlainRecordSafe(value: unknown): Record<string, unknown> {
  const result = plainRecordSchema.safeParse(
    JSON.parse(JSON.stringify(value ?? {})),
  );
  if (!result.success) {
    console.error(
      "[toPlainRecordSafe] Non-record tool input fell back to {}:",
      typeof value,
    );
  }
  return result.success ? result.data : {};
}

export function toPrismaJson(value: unknown): Prisma.InputJsonValue {
  return toJsonValue(
    JSON.parse(JSON.stringify(value ?? {})),
  ) satisfies JsonValue as Prisma.InputJsonValue;
}
