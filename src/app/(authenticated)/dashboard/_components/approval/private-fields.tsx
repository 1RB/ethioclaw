import { Lock } from "lucide-react";
import { useId } from "react";
import { Switch } from "~/components/ui/switch";
import type { PrivateInput } from "./get-private-fields";
import { PrivateField } from "./private-field";
import type { PrivateValues } from "./use-private-values";

/** Both, since the page around a frame can reach for what is typed there. */
function describeSite({ origin, within }: PrivateInput): string {
  const { host } = new URL(origin);
  if (!within) return host;
  return `${host} inside ${URL.canParse(within) ? new URL(within).host : within}`;
}

interface PrivateFieldsProps {
  inputs: PrivateInput[];
  values: PrivateValues;
  isDisabled: boolean;
}

/** The site's name comes from the browser, never from the assistant. */
export function PrivateFields({
  inputs,
  values: { typed, type, isSaved, shouldRemember, setShouldRemember },
  isDisabled,
}: PrivateFieldsProps) {
  const id = useId();
  const sites = [...new Set(inputs.map(describeSite))];
  const isOneSite = sites.length === 1;
  const canRemember = inputs.some(
    ({ kind, field, within }) => kind !== "other" && !within && !!typed[field],
  );

  return (
    <div className="border-border mt-4 space-y-3 border-t pt-4">
      <p className="text-detail text-muted-foreground flex gap-2">
        <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span className="min-w-0 break-words">
          {isOneSite ? (
            <>
              Goes straight to{" "}
              <strong className="text-foreground font-medium">
                {sites[0]}
              </strong>
              .
            </>
          ) : (
            "Goes straight to the site named at each field."
          )}{" "}
          Your assistant doesn&apos;t see it.
        </span>
      </p>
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
      {canRemember && (
        <label
          htmlFor={id}
          className="text-row flex min-h-11 items-center justify-between gap-3"
        >
          Save this password for next time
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
