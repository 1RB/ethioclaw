export const CLAUDE_MESSAGES_URL = "https://api.anthropic.com/v1/messages";

/** Our own answer to a call for a key that its owner removed meanwhile. */
export const KEY_REMOVED_STATUS = 410;

/** With it the worker says whose own key a call goes to. It never gets the key. */
export const KEY_OWNER_HEADER = "x-key-owner";
