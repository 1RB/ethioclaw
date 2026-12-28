import { FileError } from "../file-error";
import { ReadingTime } from "./reading-time";
import { TextBuilder } from "./text-builder";

/** Groups that hold something other than text. */
const HIDDEN =
  /^(fonttbl|colortbl|stylesheet|info|pict|object|header|footer|listtable|listoverridetable|rsidtbl|generator|themedata|datastore|xmlnstbl)$/;
const MAX_DEPTH = 1_000;
const TOKEN =
  /\\([a-z]{1,32})(-?\d{1,10})? ?|\\'([0-9a-f]{2})|\\([^a-z])|([{}])|[\r\n]+|([^\\{}\r\n]+)/gi;

/** The text of a rich text file. */
export function readRtf(source: string): string {
  const text = new TextBuilder();
  const time = new ReadingTime();
  const decoder = new TextDecoder("windows-1252");
  const hiddenStack: boolean[] = [];
  let isHidden = false;
  /** What stands in for a character after its number, for old readers. */
  let skip = 0;
  for (const match of source.matchAll(TOKEN)) {
    if (text.isFull) break;
    time.spend(match[0].length);
    const [, word, number, hex, symbol, brace, plain] = match;
    if (brace === "{") {
      if (hiddenStack.length >= MAX_DEPTH) {
        throw new FileError("It is damaged and can't be read.");
      }
      hiddenStack.push(isHidden);
    } else if (brace === "}") isHidden = hiddenStack.pop() ?? false;
    else if (symbol === "*") isHidden = true;
    else if (word && HIDDEN.test(word)) isHidden = true;
    else if (isHidden) continue;
    else if (word === "par" || word === "line" || word === "row") {
      text.add("\n");
    } else if (word === "tab" || word === "cell") text.add("\t");
    else if (word === "u" && number) {
      const code = Number(number);
      text.add(String.fromCharCode(code < 0 ? code + 65_536 : code));
      skip = 1;
    } else if (hex) {
      if (skip > 0) skip--;
      else text.add(decoder.decode(Buffer.from(hex, "hex")));
    } else if (symbol) text.add(symbol === "~" ? " " : symbol);
    else if (plain) {
      text.add(skip > 0 ? plain.slice(1) : plain);
      skip = 0;
    }
  }
  return text.toString();
}
