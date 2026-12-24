import { TRPCError } from "@trpc/server";

export interface MessageCursor {
  createdAt: Date;
  id: string;
}

export function encodeCursor({ createdAt, id }: MessageCursor): string {
  return `${createdAt.getTime()},${id}`;
}

export function decodeCursor(cursor: string): MessageCursor {
  const match = /^(\d{1,15}),(.+)$/.exec(cursor);
  const [, time, id] = match ?? [];
  if (!time || !id) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Unknown cursor" });
  }
  return { createdAt: new Date(Number(time)), id };
}
