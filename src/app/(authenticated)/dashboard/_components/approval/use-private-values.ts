import { useState } from "react";
import type { TypedSecret } from "~/server/browser/browser-call.schema";
import type { PrivateInput } from "./get-private-fields";

export interface PrivateValues {
  typed: Record<number, string>;
  type: (field: number, value: string) => void;
  isSaved: (input: PrivateInput) => boolean;
  shouldRemember: boolean;
  setShouldRemember: (value: boolean) => void;
  /** Whether a field still needs something. */
  isMissing: boolean;
  secrets: TypedSecret[];
}

/** Kept in this component alone, so closing the card forgets what was typed. */
export function usePrivateValues(
  inputs: PrivateInput[],
  savedOrigins: string[],
): PrivateValues {
  const [typed, setTyped] = useState<Record<number, string>>({});
  const [shouldRemember, setShouldRemember] = useState(false);
  const isSaved = ({ kind, origin, within }: PrivateInput) =>
    kind === "password" && !within && savedOrigins.includes(origin);

  return {
    typed,
    type: (field, value) =>
      setTyped((current) => ({ ...current, [field]: value })),
    isSaved,
    shouldRemember,
    setShouldRemember,
    isMissing: inputs.some((input) => !typed[input.field] && !isSaved(input)),
    secrets: inputs.flatMap(({ field }) => {
      const value = typed[field];
      return value ? [{ field, value }] : [];
    }),
  };
}
