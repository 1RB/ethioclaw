import { authClient } from "~/clients/auth/react";
import {
  getRequestOptions,
  TOO_MANY,
} from "~/components/account/request-limits";

export type SavePasswordResult =
  | { type: "saved" }
  /** Expired, or used, which can have been by a try whose answer got lost. */
  | { type: "invalid_link" }
  | { type: "error"; message: string; isUncertain: boolean };

export async function savePassword(
  token: string,
  newPassword: string,
): Promise<SavePasswordResult> {
  try {
    const { error } = await authClient.resetPassword(
      { token, newPassword },
      getRequestOptions(),
    );
    if (!error) return { type: "saved" };
    if (error.code === "INVALID_TOKEN") return { type: "invalid_link" };
    if (error.status === 429) {
      return { type: "error", message: TOO_MANY, isUncertain: false };
    }
    return {
      type: "error",
      message: "That didn't work. Try again.",
      isUncertain: error.status >= 500,
    };
  } catch {
    return {
      type: "error",
      message: "No connection. Try again.",
      isUncertain: true,
    };
  }
}
