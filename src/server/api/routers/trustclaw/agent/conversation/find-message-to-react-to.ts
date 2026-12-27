import { storedContent } from "../stored-content.schema";
import type { Tx } from "./with-instance-lock";

/** How far back it looks for the words. */
const MAX_MESSAGES = 200;

function normalize(text: string): string {
  return text.replace(/\s+/g, " ").trim().toLowerCase();
}

/** Their newest message before a reply, or the newest with these words. */
export async function findMessageToReactTo(
  tx: Tx,
  {
    instanceId,
    before,
    words,
  }: { instanceId: string; before: Date; words?: string },
): Promise<string | null> {
  const wanted = normalize(words ?? "");
  const messages = await tx.message.findMany({
    where: {
      instanceId,
      role: "user",
      messageType: "regular",
      deletedAt: null,
      createdAt: { lt: before },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: wanted ? MAX_MESSAGES : 1,
    select: { id: true, content: wanted !== "" },
  });
  if (!wanted) return messages[0]?.id ?? null;

  // The one that asks for it often repeats the words, so it comes last.
  const [newest, ...older] = messages;
  const found = [...older, ...(newest ? [newest] : [])].find(({ content }) =>
    storedContent
      .parse(content)
      .some(
        (part) => part.type === "text" && normalize(part.text).includes(wanted),
      ),
  );
  return found?.id ?? null;
}
