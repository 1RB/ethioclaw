import { trpc } from "~/clients/trpc";
import { getAssistantName } from "~/lib/greeting";

/** `initial` is from the server. It can change in Settings and in the thread. */
export function useAssistantName(initial: string): string {
  const { data } = trpc.trustclaw.getInstance.useQuery();
  return data ? getAssistantName(data.onboardingState?.name) : initial;
}
