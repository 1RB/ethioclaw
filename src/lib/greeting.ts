export const DEFAULT_ASSISTANT_NAME = "EthioClaw";

/** The name can be saved as an empty text, too. */
export function getAssistantName(name: string | null | undefined): string {
  return name?.trim() ? name.trim() : DEFAULT_ASSISTANT_NAME;
}

/** The first thing said, one text per bubble. Stored, they are joined by a blank line. */
export function greeting(name: string): string[] {
  return [
    `Hi, I'm ${name}, an AI assistant.`,
    `What do you need a hand with? Write it as messy as you like, such as "call the bank before 4, tell Sam I can't make Friday". I'll ask before I send anything.`,
  ];
}
