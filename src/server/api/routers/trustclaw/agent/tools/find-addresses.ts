/** The web addresses in a text, in the one form that can be compared. */
export function findAddresses(text: string): string[] {
  return (text.match(/https?:\/\/[^\s"'<>\\()[\]{}|`]+/gi) ?? []).flatMap(
    (match) => {
      const address = match.replace(/[.,;:!?*]+$/, "");
      return URL.canParse(address) ? [new URL(address).href] : [];
    },
  );
}
