import { FileError } from "../file-error";

/** Of a PDF. Numbers, names and strings are kept as they are written. */
export type PdfValue =
  | { type: "raw"; text: string }
  | { type: "ref"; id: number }
  | { type: "array"; items: PdfValue[] }
  | { type: "dict"; entries: Map<string, PdfValue> };

export type PdfDict = Extract<PdfValue, { type: "dict" }>;

const WHITE = new Set(["\0", "\t", "\n", "\f", "\r", " "]);
const DELIMITERS = new Set(["(", ")", "<", ">", "[", "]", "{", "}", "/", "%"]);
const MAX_DEPTH = 100;
/** Each becomes an object in memory. */
const MAX_VALUES = 2_500_000;
const MAX_MS = 5_000;
/** Asking for the time at each step would take longer than the steps. */
const STEPS_PER_LOOK = 5_000;
const TANGLED = "That PDF is too tangled to be read.";

/**
 * How much may be read of one file in all. A file can make the same part be read
 * again and again, and nothing else runs in the meantime.
 */
export class PdfBudget {
  private values = MAX_VALUES;
  private steps = 0;
  private readonly endsAt = Date.now() + MAX_MS;

  constructor(private chars: number) {}

  /** For what was unpacked. */
  allow(chars: number): void {
    this.chars += chars;
  }

  spend(chars: number, values = 0): void {
    this.chars -= chars;
    this.values -= values;
    if (this.chars < 0 || this.values < 0) throw new FileError(TANGLED);
    if (++this.steps % STEPS_PER_LOOK === 0) this.look();
  }

  /** Before something that takes long by itself, such as unpacking. */
  look(): void {
    if (Date.now() > this.endsAt) throw new FileError(TANGLED);
  }
}

/** Reads values out of a PDF's text, which is in Latin-1: one character a byte. */
export class PdfParser {
  constructor(
    private readonly source: string,
    private readonly budget: PdfBudget,
    public at = 0,
  ) {}

  private skipSpace(): void {
    const start = this.at;
    this.passSpace();
    this.budget.spend(this.at - start);
  }

  private passSpace(): void {
    for (;;) {
      const char = this.source[this.at];
      if (char === undefined) return;
      if (char === "%") {
        while (
          this.at < this.source.length &&
          !/[\r\n]/.test(this.source[this.at]!)
        )
          this.at++;
      } else if (WHITE.has(char)) this.at++;
      else return;
    }
  }

  /** Whether this word is next. It is only taken then. */
  take(word: string): boolean {
    this.skipSpace();
    if (!this.source.startsWith(word, this.at)) return false;
    this.at += word.length;
    return true;
  }

  read(depth = 0): PdfValue {
    if (depth > MAX_DEPTH) throw new Error("Nested too deeply");
    this.skipSpace();
    this.budget.spend(1, 1);
    const { source, at } = this;
    const char = source[at];
    if (char === undefined) throw new Error("It ends too early");
    if (source.startsWith("<<", at)) return this.readDict(depth);
    if (char === "[") {
      this.at++;
      const items: PdfValue[] = [];
      while (!this.take("]")) items.push(this.read(depth + 1));
      return { type: "array", items };
    }
    if (char === "(") return this.readString();
    if (char === "<") {
      const end = source.indexOf(">", at);
      this.budget.spend((end === -1 ? source.length : end) - at);
      if (end === -1) throw new Error("It ends too early");
      this.at = end + 1;
      return { type: "raw", text: source.slice(at, this.at) };
    }
    this.at++;
    while (this.at < source.length) {
      const next = source[this.at]!;
      if (WHITE.has(next) || DELIMITERS.has(next)) break;
      this.at++;
    }
    this.budget.spend(this.at - at);
    const text = source.slice(at, this.at);
    if (DELIMITERS.has(char) && char !== "/") throw new Error("Not a value");
    return this.readReference(text) ?? { type: "raw", text };
  }

  /** `12 0 R`, whose first number was just read. */
  private readReference(first: string): PdfValue | null {
    if (!/^\d{1,10}$/.test(first)) return null;
    const rest =
      /^[\0\t\n\f\r ]{1,20}\d{1,5}[\0\t\n\f\r ]{1,20}R(?![A-Za-z0-9])/.exec(
        this.source.slice(this.at, this.at + 50),
      );
    if (!rest) return null;
    this.at += rest[0].length;
    return { type: "ref", id: Number(first) };
  }

  private readDict(depth: number): PdfDict {
    this.at += 2;
    const entries = new Map<string, PdfValue>();
    while (!this.take(">>")) {
      const key = this.read(depth + 1);
      if (key.type !== "raw" || !key.text.startsWith("/")) {
        throw new Error("Not a name");
      }
      entries.set(key.text.slice(1), this.read(depth + 1));
    }
    return { type: "dict", entries };
  }

  private readString(): PdfValue {
    const start = this.at;
    let depth = 0;
    for (; this.at < this.source.length; this.at++) {
      const char = this.source[this.at];
      if (char === "\\") this.at++;
      else if (char === "(") depth++;
      else if (char === ")" && --depth === 0) {
        this.at++;
        this.budget.spend(this.at - start);
        return { type: "raw", text: this.source.slice(start, this.at) };
      }
    }
    this.budget.spend(this.at - start);
    throw new Error("It ends too early");
  }
}

/** The value as it is written, with other numbers for what it refers to. */
export function writePdfValue(
  value: PdfValue,
  getId: (id: number) => number | null,
): string {
  switch (value.type) {
    case "raw":
      return value.text;
    case "ref": {
      const id = getId(value.id);
      return id === null ? "null" : `${id} 0 R`;
    }
    case "array":
      return `[${value.items.map((item) => writePdfValue(item, getId)).join(" ")}]`;
    case "dict":
      return `<<${[...value.entries]
        .map(([key, item]) => `/${key} ${writePdfValue(item, getId)}`)
        .join("\n")}>>`;
  }
}
