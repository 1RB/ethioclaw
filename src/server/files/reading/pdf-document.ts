import { inflateSync } from "node:zlib";
import { FileError } from "../file-error";
import {
  PdfBudget,
  PdfParser,
  writePdfValue,
  type PdfDict,
  type PdfValue,
} from "./pdf-values";

const MAX_OBJECT_STREAM_BYTES = 50 * 1024 * 1024;
const MAX_UNPACKED_BYTES = 100 * 1024 * 1024;
/** What is unpacked can be read this many times over, and so can the file. */
const MAX_READS = 4;
const MIN_READ_CHARS = 1024 * 1024;
const MAX_PAGES = 20_000;
/** More than any PDF grows by when some of its pages are taken out. */
const MAX_GROWTH_BYTES = 30 * 1024 * 1024;
/** What a page can take from the groups it is in. */
const INHERITED = ["Resources", "MediaBox", "CropBox", "Rotate"];
/** They lead from a page to the rest of the document. */
const LEFT_OUT = new Set([
  "Parent",
  "StructParents",
  "StructParent",
  "B",
  "P",
  "Popup",
  "Dest",
  "A",
  "AA",
  "Beads",
]);

interface PdfObject {
  value: PdfValue;
  /** Where its data is in the file, if it is a stream. */
  stream: { start: number; end: number } | null;
}

const isDict = (value: PdfValue | undefined): value is PdfDict =>
  value?.type === "dict";

function getNumber(value: PdfValue | undefined): number | null {
  return value?.type === "raw" && /^[+-]?\d+(\.\d*)?$/.test(value.text)
    ? Number(value.text)
    : null;
}

function isName(value: PdfValue | undefined, name: string): boolean {
  return value?.type === "raw" && value.text === `/${name}`;
}

/**
 * Just enough of a PDF to count its pages and to take some of them out. It looks
 * through the whole file instead of using its table, which is often broken.
 */
export class PdfDocument {
  private readonly source: string;
  private readonly objects = new Map<number, PdfObject>();
  private readonly pages: number[] = [];
  private readonly inherited = new Map<number, Map<string, PdfValue>>();
  private readonly budget: PdfBudget;

  constructor(private readonly bytes: Buffer) {
    this.source = bytes.toString("latin1");
    this.budget = new PdfBudget(MAX_READS * bytes.length + MIN_READ_CHARS);
    try {
      this.load();
    } catch (error) {
      throw error instanceof FileError
        ? error
        : new FileError("That PDF is damaged and can't be read.");
    }
    if (this.pages.length === 0) {
      throw new FileError("That PDF has no pages that can be read.");
    }
  }

  get pageCount(): number {
    return this.pages.length;
  }

  private load(): void {
    const { source } = this;
    let root: PdfValue | undefined;
    const noteTrailer = ({ entries }: PdfDict) => {
      const encrypt = entries.get("Encrypt");
      if (encrypt && !(encrypt.type === "raw" && encrypt.text === "null")) {
        throw new FileError("That PDF is locked with a password.");
      }
      root = entries.get("Root") ?? root;
    };

    const packed = new Set<number>();
    const next = /(\d{1,10})[\0\t\n\f\r ]+\d{1,5}[\0\t\n\f\r ]+obj|trailer/g;
    for (let match = next.exec(source); match; match = next.exec(source)) {
      const parser = new PdfParser(source, this.budget, next.lastIndex);
      let object: PdfObject;
      try {
        object = { value: parser.read(), stream: null };
      } catch (error) {
        if (error instanceof FileError) throw error;
        // Something that only looks like one
        continue;
      }
      next.lastIndex = parser.at;
      if (!match[1]) {
        if (isDict(object.value)) noteTrailer(object.value);
        continue;
      }
      const id = Number(match[1]);
      if (isDict(object.value) && parser.take("stream")) {
        const start =
          parser.at +
          (source.startsWith("\r\n", parser.at)
            ? 2
            : /[\r\n]/.test(source[parser.at] ?? "")
              ? 1
              : 0);
        const end = this.findStreamEnd(object.value, start);
        object.stream = { start, end };
        next.lastIndex = end;
        if (isName(object.value.entries.get("Type"), "XRef")) {
          noteTrailer(object.value);
        }
        if (isName(object.value.entries.get("Type"), "ObjStm")) packed.add(id);
      }
      this.objects.set(id, object);
    }
    this.unpack(packed);
    this.findPages(root);
  }

  private findStreamEnd({ entries }: PdfDict, start: number): number {
    const length = getNumber(entries.get("Length"));
    if (length !== null && length >= 0) {
      const end = start + length;
      if (/^\s{0,4}endstream/.test(this.source.slice(end, end + 14)))
        return end;
    }
    const found = this.source.indexOf("endstream", start);
    if (found === -1) return this.source.length;
    const before = this.source.slice(found - 2, found);
    return found - (before === "\r\n" ? 2 : /[\r\n]$/.test(before) ? 1 : 0);
  }

  private unpack(ids: Set<number>): void {
    let left = MAX_UNPACKED_BYTES;
    for (const id of ids) {
      const { value, stream } = this.objects.get(id)!;
      if (!isDict(value) || !stream) continue;
      const count = getNumber(this.resolve(value.entries.get("N")));
      const first = getNumber(this.resolve(value.entries.get("First")));
      if (count === null || first === null || left <= 0) continue;
      const data = this.bytes.subarray(stream.start, stream.end);
      const limit = Math.min(left, MAX_OBJECT_STREAM_BYTES);
      this.budget.look();
      let content: Buffer;
      try {
        content = value.entries.has("Filter")
          ? inflateSync(data, { maxOutputLength: limit })
          : data;
      } catch (error) {
        const isTooLarge =
          error instanceof Error &&
          "code" in error &&
          error.code === "ERR_BUFFER_TOO_LARGE";
        if (isTooLarge) left -= limit;
        continue;
      }
      left -= content.length;
      const text = content.toString("latin1");
      this.budget.allow(MAX_READS * text.length);
      const table = text
        .slice(0, first)
        .matchAll(/(\d{1,10})\s{1,20}(\d{1,10})/g);
      let index = 0;
      for (const [, name, place] of table) {
        if (index++ >= count) break;
        const inner = Number(name);
        const offset = Number(place);
        // One that stands by itself is newer in most files that have both.
        if (this.objects.get(inner)?.stream) continue;
        try {
          this.objects.set(inner, {
            value: new PdfParser(text, this.budget, first + offset).read(),
            stream: null,
          });
        } catch (error) {
          if (error instanceof FileError) throw error;
          // The others may be fine.
        }
      }
    }
  }

  private resolve(value: PdfValue | undefined): PdfValue | undefined {
    let current = value;
    for (let step = 0; step < 10 && current?.type === "ref"; step++) {
      current = this.objects.get(current.id)?.value;
    }
    return current;
  }

  private findPages(root: PdfValue | undefined): void {
    const seen = new Set<number>();
    const visit = (
      ref: PdfValue | undefined,
      inherited: Map<string, PdfValue>,
    ) => {
      if (ref?.type !== "ref" || seen.has(ref.id)) return;
      if (this.pages.length >= MAX_PAGES) return;
      seen.add(ref.id);
      const node = this.resolve(ref);
      if (!isDict(node)) return;
      const own = new Map(inherited);
      for (const key of INHERITED) {
        const value = node.entries.get(key);
        if (value) own.set(key, value);
      }
      const kids = this.resolve(node.entries.get("Kids"));
      if (kids?.type === "array") {
        this.budget.spend(kids.items.length);
        for (const kid of kids.items) visit(kid, own);
        return;
      }
      this.pages.push(ref.id);
      this.inherited.set(ref.id, own);
    };
    const catalog = this.resolve(root);
    if (isDict(catalog)) visit(catalog.entries.get("Pages"), new Map());
    if (this.pages.length > 0) return;
    // Without a table of contents that works, the pages in their order.
    for (const [id, { value }] of this.objects) {
      if (isDict(value) && isName(value.entries.get("Type"), "Page")) {
        this.pages.push(id);
        this.inherited.set(id, new Map());
      }
    }
  }

  /** A PDF with only these pages, counted from 1. */
  takePages(first: number, last: number): Buffer {
    const chosen = this.pages.slice(first - 1, last);
    const pages = new Set(chosen);
    const others = new Set(this.pages.filter((id) => !pages.has(id)));
    const ids = new Map<number, number>();
    const waiting: number[] = [];
    // 1 is the catalog, 2 the list of pages.
    const getId = (id: number): number | null => {
      if (others.has(id) || !this.objects.has(id)) return null;
      const known = ids.get(id);
      if (known) return known;
      const made = ids.size + 3;
      ids.set(id, made);
      waiting.push(id);
      return made;
    };

    const pieces: Buffer[] = [];
    const offsets: number[] = [];
    let length = 0;
    const write = (piece: string | Buffer) => {
      const buffer =
        typeof piece === "string" ? Buffer.from(piece, "latin1") : piece;
      pieces.push(buffer);
      length += buffer.length;
      if (length > this.bytes.length + MAX_GROWTH_BYTES) {
        throw new FileError("That PDF is too tangled to be read.");
      }
    };
    const writeObject = (id: number, body: string, data?: Buffer) => {
      offsets[id] = length;
      write(`${id} 0 obj\n${body}\n`);
      if (data) {
        write("stream\n");
        write(data);
        write("\nendstream\n");
      }
      write("endobj\n");
    };

    write("%PDF-1.7\n%\xe2\xe3\xcf\xd3\n");
    const kids = chosen.map((id) => `${getId(id)!} 0 R`).join(" ");
    writeObject(1, "<</Type /Catalog /Pages 2 0 R>>");
    writeObject(2, `<</Type /Pages /Count ${chosen.length} /Kids [${kids}]>>`);
    for (let id = waiting.shift(); id !== undefined; id = waiting.shift()) {
      const { value, stream } = this.objects.get(id)!;
      const made = ids.get(id)!;
      let written = value;
      if (isDict(value)) {
        const isPage = pages.has(id);
        const isNote =
          value.entries.has("Subtype") && value.entries.has("Rect");
        const entries = new Map(
          [...(isPage ? this.inherited.get(id)! : []), ...value.entries].filter(
            ([key]) => !((isPage || isNote) && LEFT_OUT.has(key)),
          ),
        );
        // It may stand in another object, which isn't needed for it.
        if (stream) {
          entries.set("Length", {
            type: "raw",
            text: String(stream.end - stream.start),
          });
        }
        if (isPage) {
          entries.set("Type", { type: "raw", text: "/Page" });
          entries.set("Parent", { type: "raw", text: "2 0 R" });
        }
        written = { type: "dict", entries };
      }
      writeObject(
        made,
        writePdfValue(written, getId),
        stream ? this.bytes.subarray(stream.start, stream.end) : undefined,
      );
    }

    const start = length;
    const count = ids.size + 3;
    write(`xref\n0 ${count}\n0000000000 65535 f \n`);
    for (let id = 1; id < count; id++) {
      write(`${String(offsets[id] ?? 0).padStart(10, "0")} 00000 n \n`);
    }
    write(
      `trailer\n<</Size ${count} /Root 1 0 R>>\nstartxref\n${start}\n%%EOF\n`,
    );
    return Buffer.concat(pieces, length);
  }
}
