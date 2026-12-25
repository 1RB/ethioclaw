import type { useRouter } from "next/navigation";
import { getHasShownConversation } from "~/clients/trpc/request-instance";

/** Leads to the conversation of whoever just signed in. */
export function openConversation(router: ReturnType<typeof useRouter>): void {
  // Someone had theirs open in this tab before. Only a full page load drops
  // what the router and the query cache still hold of it.
  if (getHasShownConversation()) window.location.replace("/dashboard");
  else router.replace("/dashboard");
}
