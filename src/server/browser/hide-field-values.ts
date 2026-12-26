import { MASK } from "./hide-secrets";

const FIELD =
  /^(\s*)- '?(?:textbox|searchbox|spinbutton|combobox)(?: "(?:[^"\\]|\\.)*")?(?: \[[^\]]*\])*'?/;

/**
 * Takes the contents of all fields out of an outline. A code that is spread over
 * six boxes shows up as six digits, which nothing else would recognise.
 */
export function hideFieldValues(outline: string): string {
  let fieldIndent = -1;
  return outline
    .split("\n")
    .map((line) => {
      const indent = line.search(/\S/);
      if (fieldIndent >= 0 && indent > fieldIndent) {
        if (/^\s*- option /.test(line)) return line.replace(" [selected]", "");
        return line.replace(/^(\s*- text:).*$/, `$1 ${MASK}`);
      }
      const field = FIELD.exec(line);
      fieldIndent = field ? indent : -1;
      if (!field) return line;
      const rest = line.slice(field[0].length);
      return /^: ./.test(rest) ? `${field[0]}: ${MASK}` : line;
    })
    .join("\n");
}
