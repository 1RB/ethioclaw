interface Prompts {
  identityPrompt: string | null;
  soulPrompt: string | null;
}

const NAME_LINE = /^\*\*Name:\*\* ?(.*)$/m;

function toNameLine(name: string): string {
  // One saved earlier can hold line breaks, which would end the line early.
  return `**Name:** ${name.replace(/\s+/g, " ").trim()}`;
}

export function createIdentityPrompt(name: string): string {
  return `## Identity\n\n${toNameLine(name)}`;
}

/** The setup screens of an earlier version wrote "You are Sam 🦊, a kind ...". */
function renameInSoul(
  soulPrompt: string,
  previousName: string,
  name: string,
): string {
  const opening = `You are ${previousName} `;
  const start = soulPrompt.indexOf(opening);
  return start < 0
    ? soulPrompt
    : `${soulPrompt.slice(0, start)}You are ${name} ${soulPrompt.slice(start + opening.length)}`;
}

/**
 * Changes the name wherever the prompts state it, and nothing else, so an older
 * assistant keeps its personality and backstory.
 */
export function renameAssistant(
  { identityPrompt, soulPrompt }: Prompts,
  name: string,
): Prompts {
  if (!identityPrompt) {
    return { identityPrompt: createIdentityPrompt(name), soulPrompt };
  }
  const previousName = NAME_LINE.exec(identityPrompt)?.[1];
  if (previousName === undefined) {
    return {
      identityPrompt: `${createIdentityPrompt(name)}\n\n${identityPrompt}`,
      soulPrompt,
    };
  }
  return {
    // A function, since a name may contain "$&"
    identityPrompt: identityPrompt.replace(NAME_LINE, () => toNameLine(name)),
    soulPrompt: soulPrompt && renameInSoul(soulPrompt, previousName, name),
  };
}
