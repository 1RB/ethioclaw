import { zodSchema } from "ai";
import type { Tool } from "ai";
import moment from "moment-timezone";
import type { FileOrigin } from "~/generated/prisma/client";
import { db } from "~/server/clients/db";
import { formatSize } from "~/server/files/format-size";
import { listFilesInput, type ListFilesInput } from "./list-files.schema";

const MAX_LISTED = 40;

const FROM: Record<FileOrigin, string> = {
  user: "them",
  assistant: "you",
  browser: "your browser",
};

interface ListedFile {
  fileId: string;
  name: string;
  mediaType: string;
  size: string;
  from: string;
  at: string;
}

export function createListFilesTool(
  instanceId: string,
  timezone: string,
): Tool<ListFilesInput, { files: ListedFile[]; total: number }> {
  return {
    description:
      "List the files that were shared here or that you made, the newest first",
    inputSchema: zodSchema(listFilesInput),
    execute: async ({ name }) => {
      const where = {
        instanceId,
        status: "ready" as const,
        isAttached: true,
        ...(name && {
          name: { contains: name, mode: "insensitive" as const },
        }),
      };
      const [rows, total] = await Promise.all([
        db.storedFile.findMany({
          where,
          orderBy: { createdAt: "desc" },
          take: MAX_LISTED,
          select: {
            id: true,
            name: true,
            mediaType: true,
            size: true,
            origin: true,
            createdAt: true,
          },
        }),
        db.storedFile.count({ where }),
      ]);
      return {
        total,
        files: rows.map(({ id, size, origin, createdAt, ...file }) => ({
          fileId: id,
          ...file,
          size: formatSize(size),
          from: FROM[origin],
          at: moment(createdAt).tz(timezone).format("YYYY-MM-DD HH:mm"),
        })),
      };
    },
  };
}
