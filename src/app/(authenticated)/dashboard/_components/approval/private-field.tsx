import { useId } from "react";
import { Input } from "~/components/ui/input";
import type { PrivateInput } from "./get-private-fields";

interface PrivateFieldProps {
  input: PrivateInput;
  /** Named when the form's fields go to different ones. */
  site: string | null;
  value: string;
  isSaved: boolean;
  isDisabled: boolean;
  onChange: (value: string) => void;
}

/** Nothing typed here is kept in the page, in a draft or with the request. */
export function PrivateField({
  input: { label, kind, autofill, picker, options },
  site,
  value,
  isSaved,
  isDisabled,
  onChange,
}: PrivateFieldProps) {
  const id = useId();
  const className =
    "rounded-control bg-background h-11 text-base shadow-none md:text-base";

  return (
    <div>
      <label
        htmlFor={id}
        className="text-muted-foreground text-detail mb-1 block"
      >
        {label}
        {site && (
          <strong className="text-foreground block font-medium break-words">
            Goes to {site}
          </strong>
        )}
      </label>
      {options ? (
        <select
          id={id}
          value={value}
          disabled={isDisabled}
          autoComplete={autofill}
          className={`${className} border-input focus-visible:ring-ring w-full border px-3 outline-none focus-visible:ring-2`}
          onChange={(event) => onChange(event.target.value)}
        >
          <option value="">Choose</option>
          {options.filter(Boolean).map((option, index) => (
            <option key={index}>{option}</option>
          ))}
        </select>
      ) : (
        <Input
          id={id}
          type={picker ?? (kind === "other" ? "text" : "password")}
          value={value}
          disabled={isDisabled}
          placeholder={isSaved ? "Use the saved password" : undefined}
          autoComplete={autofill ?? "off"}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className={className}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </div>
  );
}
