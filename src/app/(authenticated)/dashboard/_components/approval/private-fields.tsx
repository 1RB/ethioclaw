import { useEffect, useId } from "react";
import { Switch } from "~/components/ui/switch";
import { describeSite, getOnlySite } from "./describe-sites";
import type { PrivateInput } from "./get-private-fields";
import { PrivateField } from "./private-field";
import { endPrivateTyping, usePrivateTyping } from "./use-private-typing";
import type { PrivateValues } from "./use-private-values";

interface PrivateFieldsProps {
  inputs: PrivateInput[];
  values: PrivateValues;
  isDisabled: boolean;
}

/** What only the user can type. The card's first line names the site. */
export function PrivateFields({
  inputs,
  values: { typed, type, isSaved, shouldRemember, setShouldRemember },
  isDisabled,
}: PrivateFieldsProps) {
  const id = useId();
  const isOneSite = getOnlySite(inputs) !== null;
  const canRemember = inputs.some(
    ({ kind, field, within }) => kind !== "other" && !within && !!typed[field],
  );

  // Fields that go away or are turned off may never say that they lost the focus
  useEffect(() => {
    if (isDisabled) endPrivateTyping(id);
    return () => endPrivateTyping(id);
  }, [id, isDisabled]);

  return (
    <div className="space-y-3">
      <div
        className="space-y-3"
        onFocus={() => usePrivateTyping.setState({ typingIn: id })}
        onBlur={() => endPrivateTyping(id)}
      >
        {inputs.map((input) => (
          <PrivateField
            key={input.field}
            input={input}
            site={isOneSite ? null : describeSite(input)}
            value={typed[input.field] ?? ""}
            isSaved={isSaved(input)}
            isDisabled={isDisabled}
            onChange={(value) => type(input.field, value)}
          />
        ))}
      </div>
      {canRemember && (
        <label
          htmlFor={id}
          className="text-row flex min-h-11 items-center justify-between gap-3"
        >
          Save for next time
          <Switch
            id={id}
            checked={shouldRemember}
            disabled={isDisabled}
            onCheckedChange={setShouldRemember}
          />
        </label>
      )}
    </div>
  );
}
