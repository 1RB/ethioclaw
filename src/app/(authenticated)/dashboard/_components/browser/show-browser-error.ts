import { isTrpcError } from "~/clients/trpc/errors";
import {
  showErrorToast,
  showTrpcErrorToast,
} from "~/components/core/toast-notifications";

/** The browser says itself what went wrong there, in words for the user. */
const WITH_REASON = [
  "NOT_FOUND",
  "BAD_REQUEST",
  "SERVICE_UNAVAILABLE",
  "CONFLICT",
];

export function getErrorCode(error: unknown): string | null {
  if (!isTrpcError(error)) return null;
  return (error.data as { code?: string } | undefined)?.code ?? null;
}

export function showBrowserError(error: unknown): void {
  const isExplained = WITH_REASON.includes(getErrorCode(error) ?? "");
  if (isExplained && error instanceof Error) showErrorToast(error.message);
  else showTrpcErrorToast(error);
}
