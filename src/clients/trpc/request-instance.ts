let currentId: string | null = null;

/**
 * Names the assistant that this page shows. The server refuses what is meant for
 * another one than the session's, so a tab never acts in an account that logged
 * in elsewhere. Null while no conversation is open.
 */
export function setRequestInstance(instanceId: string | null): void {
  currentId = instanceId;
}

export function getRequestInstance(): string | null {
  return currentId;
}
