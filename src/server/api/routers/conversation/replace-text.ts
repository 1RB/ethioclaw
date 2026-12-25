import type { Prisma } from "~/generated/prisma/client";
import { toPrismaJson } from "../trustclaw/agent/context/build-context";
import { storedContent } from "../trustclaw/agent/stored-content.schema";

export function getText(content: Prisma.JsonValue): string {
  return storedContent
    .parse(content)
    .flatMap((part) => (part.type === "text" ? [part.text] : []))
    .join("\n");
}

/** The same content with another text. Images stay where they are. */
export function replaceText(
  content: Prisma.JsonValue,
  text: string,
): Prisma.InputJsonValue {
  const others = storedContent
    .parse(content)
    .filter((part) => part.type !== "text");
  return toPrismaJson([...others, { type: "text", text }]);
}
