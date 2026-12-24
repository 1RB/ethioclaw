import { zodSchema } from "ai";
import type { Tool } from "ai";
import { db } from "~/server/clients/db";
import { toPrismaJson } from "../context/build-context";
import {
  briefPublishSchema,
  type BriefPublishInput,
} from "./brief-publish.schema";

export function createBriefPublishTool(
  instanceId: string,
): Tool<BriefPublishInput, { published: boolean }> {
  return {
    description: "Publish the user's brief to the top of their Home screen",
    inputSchema: zodSchema(briefPublishSchema),
    execute: async ({ headline, sections }) => {
      await db.brief.create({
        data: { instanceId, headline, sections: toPrismaJson(sections) },
      });
      return { published: true };
    },
  };
}
