import type { Prisma } from "~/generated/prisma/client";
import { db } from "~/server/clients/db";
import { seal, unseal } from "~/server/saved-logins/seal";
import {
  browserState,
  EMPTY_STATE,
  type BrowserStateData,
} from "./browser-state.schema";

const getOwner = (instanceId: string) => `${instanceId} browser-state`;

/** What can't be opened any more, or read, counts as nothing. */
function open(instanceId: string, sealed: string | undefined) {
  const text = sealed ? unseal(sealed, getOwner(instanceId)) : null;
  if (text === null) return EMPTY_STATE;
  return browserState.catch(EMPTY_STATE).parse(JSON.parse(text));
}

export async function loadState(instanceId: string): Promise<BrowserStateData> {
  const row = await db.browserState.findUnique({
    where: { instanceId },
    select: { sealed: true },
  });
  return open(instanceId, row?.sealed);
}

/** Changes it while nobody else does, so that two sessions don't undo each other. */
export async function changeState(
  tx: Prisma.TransactionClient,
  instanceId: string,
  change: (state: BrowserStateData) => BrowserStateData,
): Promise<void> {
  await tx.browserState.upsert({
    where: { instanceId },
    create: { instanceId, sealed: "" },
    update: {},
  });
  await tx.$executeRaw`
    SELECT 1 FROM composio_claw_browser_state
    WHERE "instanceId" = ${instanceId} FOR UPDATE
  `;
  const row = await tx.browserState.findUniqueOrThrow({
    where: { instanceId },
    select: { sealed: true },
  });
  const state = change(open(instanceId, row.sealed));
  await tx.browserState.update({
    where: { instanceId },
    data: { sealed: seal(JSON.stringify(state), getOwner(instanceId)) },
  });
}
