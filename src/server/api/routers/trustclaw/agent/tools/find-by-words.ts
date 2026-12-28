import { db } from "~/server/clients/db";

const SEARCHED = 300;
const MIN_WORD_LENGTH = 2;

function getWords(text: string): Set<string> {
  const words = text.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  return new Set(words.filter(({ length }) => length >= MIN_WORD_LENGTH));
}

/**
 * The memories that share the most words with the query, then the newest. Long
 * words count for more, since the short ones are in everything.
 */
export async function findByWords(
  instanceId: string,
  query: string,
  limit: number,
): Promise<string[]> {
  const memories = await db.memory.findMany({
    where: { instanceId },
    select: { content: true },
    orderBy: { createdAt: "desc" },
    take: SEARCHED,
  });
  const wanted = getWords(query);
  return memories
    .map(({ content }) => {
      const shared = [...getWords(content)].filter((word) => wanted.has(word));
      return {
        content,
        score: shared.reduce((total, { length }) => total + length, 0),
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ content }) => content);
}
