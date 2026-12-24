import moment from "moment";
import { createComposioClient } from "~/server/clients/composio";
import { withTimeout } from "~/server/with-timeout";
import { describeApp } from "../trustclaw/agent/approvals/describe-app";

const PAGE_SIZE = 100;
const TIMEOUT_MESSAGE = "Composio didn't answer in time";

interface FindParams {
  /** All apps if it is missing. */
  toolkit?: string;
  /** Leaves out sign-ins that expired or were never finished. */
  isActiveOnly?: boolean;
}

interface ConnectedAccount {
  id: string;
  toolkit: string;
  isActive: boolean;
}

/** The user's sign-ins to apps. Unlike a session, this needs only one request. */
export async function findConnectedAccounts(
  userId: string,
  { toolkit, isActiveOnly = false }: FindParams = {},
): Promise<ConnectedAccount[]> {
  const { connectedAccounts } = createComposioClient().getClient();
  const found: ConnectedAccount[] = [];
  let cursor: string | null = null;
  do {
    const page: Awaited<ReturnType<typeof connectedAccounts.list>> =
      await connectedAccounts.list({
        user_ids: [userId],
        limit: PAGE_SIZE,
        ...(toolkit && { toolkit_slugs: [toolkit] }),
        ...(isActiveOnly && { statuses: ["ACTIVE"] }),
        ...(cursor && { cursor }),
      });
    found.push(
      ...page.items.map((item) => ({
        id: item.id,
        toolkit: item.toolkit.slug,
        isActive: item.status === "ACTIVE",
      })),
    );
    cursor = page.next_cursor ?? null;
  } while (cursor);
  return found;
}

function isGone(error: unknown): boolean {
  return error instanceof Error && "status" in error && error.status === 404;
}

async function deleteAccount(id: string): Promise<void> {
  const { connectedAccounts } = createComposioClient().getClient();
  try {
    const { success } = await connectedAccounts.delete(id);
    if (!success) throw new Error(`Composio kept the connection ${id}`);
  } catch (error) {
    if (!isGone(error)) throw error;
  }
}

/**
 * Deletes the user's sign-ins for one app or for all of them. Returns the names
 * of the apps that are still connected, or null if Composio couldn't say what is
 * connected. It never throws and never takes longer than `timeoutMs`.
 */
export async function disconnectApps(
  userId: string,
  { toolkit, timeoutMs }: { toolkit?: string; timeoutMs: number },
): Promise<string[] | null> {
  const deadline = moment().add(timeoutMs, "ms");
  let accounts: ConnectedAccount[];
  try {
    accounts = await withTimeout(
      findConnectedAccounts(userId, { toolkit }),
      timeoutMs,
      TIMEOUT_MESSAGE,
    );
  } catch (error) {
    console.error("[toolkits] reading the connections failed:", error);
    return null;
  }

  const rest = Math.max(0, deadline.diff(moment()));
  const results = await Promise.allSettled(
    accounts.map(({ id }) =>
      withTimeout(deleteAccount(id), rest, TIMEOUT_MESSAGE),
    ),
  );
  const left = accounts.filter(({ isActive }, index) => {
    const result = results[index];
    if (result?.status !== "rejected") return false;
    console.error("[toolkits] disconnecting failed:", result.reason);
    return isActive;
  });
  return getAppNames(left);
}

export function getAppNames(accounts: ConnectedAccount[]): string[] {
  return [
    ...new Set(accounts.map(({ toolkit }) => describeApp([toolkit]).name)),
  ];
}
