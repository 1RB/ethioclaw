import { z } from "zod";

const block = z.object({ type: z.string() }).passthrough();
const resultBlock = z
  .object({ type: z.literal("tool_result"), content: z.array(block) })
  .passthrough();
const photoBlock = z.object({
  type: z.literal("image"),
  source: z.object({ type: z.literal("base64") }),
});
const message = z
  .object({ content: z.union([z.string(), z.array(block)]) })
  .passthrough();
const request = z.object({ messages: z.array(message) }).passthrough();

type Block = z.infer<typeof block>;

const NOTE: Block = {
  type: "text",
  text: "[An earlier picture that no longer fits in here]",
};
/** Each time another one goes, Claude reads everything after it anew. */
const BATCH = 5;

/** Changes every photo, also those that tools returned, in their order. */
function mapPhotos(blocks: Block[], change: (photo: Block) => Block): Block[] {
  return blocks.map((part) => {
    if (photoBlock.safeParse(part).success) return change(part);
    const result = resultBlock.safeParse(part);
    if (!result.success) return part;
    return { ...result.data, content: mapPhotos(result.data.content, change) };
  });
}

/** Takes the oldest photos out of a request to Claude until it fits. */
export function leaveOutPhotos(body: string, maxBytes: number): string {
  const excess = Buffer.byteLength(body) - maxBytes;
  if (excess <= 0) return body;
  const parsed = request.parse(JSON.parse(body));
  const change = (onPhoto: (photo: Block) => Block) =>
    parsed.messages.map((entry) => ({
      ...entry,
      content:
        typeof entry.content === "string"
          ? entry.content
          : mapPhotos(entry.content, onPhoto),
    }));

  const sizes: number[] = [];
  change((photo) => {
    sizes.push(JSON.stringify(photo).length - JSON.stringify(NOTE).length);
    return photo;
  });
  let needed = 0;
  for (let freed = 0; needed < sizes.length && freed < excess; needed++) {
    freed += sizes[needed]!;
  }
  // The newest stays if it can, since it is what this step is about.
  const count = Math.max(
    needed,
    Math.min(Math.ceil(needed / BATCH) * BATCH, sizes.length - 1),
  );

  let index = 0;
  const messages = change((photo) => (index++ < count ? NOTE : photo));
  return JSON.stringify({ ...parsed, messages });
}
