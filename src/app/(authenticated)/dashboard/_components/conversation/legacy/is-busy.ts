import type { ChatStatus } from "ai";

export function isBusy(status: ChatStatus): boolean {
  return status === "submitted" || status === "streaming";
}
