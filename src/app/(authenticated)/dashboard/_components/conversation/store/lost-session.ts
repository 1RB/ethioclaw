/** Written when someone logs out, for the other tabs to hear about it. */
export const LOGGED_OUT_KEY = "ethioclaw:logged-out-at";

/** Why this page can't go on: nobody is logged in, or it belongs to another assistant. */
export type LostReason = "logged_out" | "replaced";

/** What an answer of the server says about the session, by its HTTP status. */
export function getLostReason(status: number | undefined): LostReason | null {
  if (status === 401) return "logged_out";
  return status === 412 ? "replaced" : null;
}
