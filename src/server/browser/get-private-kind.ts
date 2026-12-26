import type { PrivateField } from "./browser-call.schema";

export interface ElementHints {
  type: string;
  id: string;
  name: string;
  autocomplete: string;
  /** Its labels and other texts. */
  texts: string[];
  /** Whether it takes a text or a choice, as opposed to a tick or a file. */
  isTyped: boolean;
}

const CODE =
  /\b(otp|cvv2?|cvc2?|csc|pin|one time (code|password)|verification code|security (code|number)|card (number|no|code)|cardnumber)\b/;
const PASSWORD =
  /\b(pass|password|passwd|passwort|passcode|passphrase|pwd|kennwort|senha|contrase(ñ|n)a|mot de passe|parola)\b|የይለፍ/;
const NEW =
  /\b(new|confirm|confirmation|repeat|again|retype|re enter|verify)\b/;

/** "userPin" and "user_pin" both read as "user pin". */
function toWords(text: string): string {
  return text
    .replace(/([a-z\d])([A-Z])/g, "$1 $2")
    .replace(/[_\-.[\]:]+/g, " ")
    .replace(/\s+/g, " ")
    .toLowerCase();
}

/**
 * What a field asks for that the assistant must not know, or null. Only what is
 * clearly a password counts as one, since those can be saved.
 */
export function getPrivateKind({
  type,
  id,
  name,
  autocomplete,
  texts,
  isTyped,
}: ElementHints): PrivateField["kind"] | null {
  if (!isTyped) return null;
  const words = toWords([...texts, name, id].join(" "));
  if (/\bnew-password\b/.test(autocomplete)) return "new-password";
  if (/\bcurrent-password\b/.test(autocomplete)) return "password";
  if (/\bone-time-code\b|\bcc-/.test(autocomplete) || CODE.test(words)) {
    return "other";
  }
  if (type !== "password") return PASSWORD.test(words) ? "other" : null;
  if (!PASSWORD.test(words)) return "other";
  return NEW.test(words) ? "new-password" : "password";
}
