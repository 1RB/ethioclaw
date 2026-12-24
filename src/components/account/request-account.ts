import { authClient } from "~/clients/auth/react";
import { readFirstMessage } from "~/lib/first-message";
import type { AccountPanelMode } from "./account-panel-store";
import type { AccountInput } from "./account-form.schema";
import { getRequestOptions, TOO_MANY } from "./request-limits";

export interface AccountError {
  field: "login" | "password" | "root";
  message: string;
  /** Registering can't work with this email. Signing in can. */
  isTaken?: boolean;
  /** The server may have made the account all the same. */
  isUncertain?: boolean;
  /** The server knows no such email and password. */
  isMismatch?: boolean;
}

export type AccountResult =
  | { type: "done"; userId: string }
  | { type: "error"; error: AccountError };

function fail(
  message: string,
  rest: Partial<Omit<AccountError, "message">> = {},
): AccountResult {
  return { type: "error", error: { field: "root", message, ...rest } };
}

async function signIn({ login, password }: AccountInput) {
  return login.includes("@")
    ? authClient.signIn.email({ email: login, password }, getRequestOptions())
    : authClient.signIn.username(
        { username: login, password },
        getRequestOptions(),
      );
}

async function requestSignIn(input: AccountInput): Promise<AccountResult> {
  const { data, error } = await signIn(input);
  if (data) return { type: "done", userId: data.user.id };
  const status = error?.status ?? 0;
  if (status === 429) return fail(TOO_MANY);
  return status >= 400 && status < 500
    ? fail("That didn't match. Check your email and password.", {
        isMismatch: true,
      })
    : fail("Sign-in failed. Try again.");
}

async function requestRegister(
  input: AccountInput,
  wasUncertain: boolean,
): Promise<AccountResult> {
  const { login: email, password } = input;
  const { data, error } = await authClient.signUp.email(
    { email, password, name: "" },
    getRequestOptions(),
  );
  if (data) return { type: "done", userId: data.user.id };
  const { code = "", status = 0 } = error ?? {};
  if (status === 429) return fail(TOO_MANY);
  if (code.startsWith("USER_ALREADY_EXISTS")) {
    // Perhaps by the try before, whose answer got lost
    if (wasUncertain) {
      const retried = await requestSignIn(input);
      if (retried.type === "done") return retried;
    }
    return fail("This email has an account.", {
      field: "login",
      isTaken: true,
    });
  }
  if (code === "INVALID_EMAIL") {
    return fail("That doesn't look like an email address", { field: "login" });
  }
  return status >= 400 && status < 500
    ? fail("That didn't work. No account was made. Try again.")
    : fail("That didn't work. Try again.", { isUncertain: true });
}

/** Makes an account or signs in, and says in plain words what went wrong. */
export async function requestAccount(
  mode: AccountPanelMode,
  input: AccountInput,
  wasUncertain: boolean,
): Promise<AccountResult> {
  try {
    return mode === "register"
      ? await requestRegister(input, wasUncertain)
      : await requestSignIn(input);
  } catch {
    return fail(
      readFirstMessage()
        ? "No connection. Your message is still here."
        : "No connection. Try again.",
      { isUncertain: true },
    );
  }
}
