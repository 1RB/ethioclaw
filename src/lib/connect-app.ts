import { z } from "zod";

/** The apps that a card in the thread can connect, with a fixed request. */
export const connectToolkit = z.enum(["gmail"]);
export type ConnectToolkit = z.infer<typeof connectToolkit>;

export const CONNECT_APP_NAMES: Record<ConnectToolkit, string> = {
  gmail: "Gmail",
};

/**
 * What Google may ask for. The real consent screen hasn't been compared with it,
 * so it only says what holds either way. This is the one place to change it.
 */
const GMAIL_RIGHTS = {
  ask: "Google may also ask to let me send and change email. I'll show you anything before I send, change or delete it.",
  auto: "Google may also ask to let me send and change email. Approvals are off, so I can do that without asking.",
} as const;

/** What the assistant's stored reply says above the card. */
export function getConnectReply(approvalMode: "ask" | "auto"): string {
  return `To catch you up, I need to read your Gmail.\n\n${GMAIL_RIGHTS[approvalMode]}`;
}

/** Small print of the card. It is drawn, not stored. */
export const CONNECT_CARD_NOTE =
  "Google may show the name Composio. That's the service we use to connect apps. Disconnect any time in Apps.";
export const CONNECT_CARD_OTHER = "Use another email? Tell me which.";
