const NAMED: Record<string, string> = {
  amp: "&",
  apos: "'",
  copy: "©",
  euro: "€",
  gt: ">",
  hellip: "…",
  laquo: "«",
  ldquo: "“",
  lsquo: "‘",
  lt: "<",
  mdash: "—",
  nbsp: " ",
  ndash: "–",
  quot: '"',
  raquo: "»",
  rdquo: "”",
  rsquo: "’",
  shy: "",
};

/** `&amp;` and the like as what they stand for. */
function decodeEntities(text: string): string {
  return text.includes("&")
    ? text.replace(
        /&(?:#(\d{1,7})|#x([0-9a-f]{1,6})|([a-z]{2,8}));/gi,
        (match, decimal?: string, hex?: string, name?: string) => {
          if (name) return NAMED[name] ?? match;
          const code = parseInt(decimal ?? hex ?? "", decimal ? 10 : 16);
          return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
        },
      )
    : text;
}

export type XmlPiece =
  | { type: "text"; text: string }
  /** `source` is all of the tag, for `getAttribute`. */
  | { type: "open"; name: string; source: string; isEmpty: boolean }
  | { type: "close"; name: string };

function findTagEnd(source: string, from: number): number {
  let quote = "";
  for (let at = from; at < source.length; at++) {
    const char = source[at]!;
    if (quote) {
      if (char === quote) quote = "";
    } else if (char === '"' || char === "'") quote = char;
    else if (char === ">") return at;
  }
  return -1;
}

const NONE: ReadonlySet<string> = new Set();

/**
 * Goes through XML, or HTML that is close to it, piece by piece. It resolves no
 * entities but characters and loads nothing, so a document can't make it.
 */
export function* readXml(
  source: string,
  /** Tags to leave out with all that is in them, in lower case. */
  hidden: ReadonlySet<string> = NONE,
): Generator<XmlPiece> {
  const lower = hidden.size > 0 ? source.toLowerCase() : "";
  let at = 0;
  while (at < source.length) {
    const start = source.indexOf("<", at);
    const text = source.slice(at, start === -1 ? undefined : start);
    if (text) yield { type: "text", text: decodeEntities(text) };
    if (start === -1) return;

    if (source.startsWith("<!--", start)) {
      const end = source.indexOf("-->", start + 4);
      if (end === -1) return;
      at = end + 3;
      continue;
    }
    if (source.startsWith("<![CDATA[", start)) {
      const end = source.indexOf("]]>", start + 9);
      yield {
        type: "text",
        text: source.slice(start + 9, end === -1 ? undefined : end),
      };
      if (end === -1) return;
      at = end + 3;
      continue;
    }
    const end = findTagEnd(source, start + 1);
    if (end === -1) return;
    at = end + 1;
    const tag = source.slice(start + 1, end);
    if (tag.startsWith("/")) {
      yield { type: "close", name: tag.slice(1).trim() };
    } else if (!/^[?!]/.test(tag)) {
      const name = /^[^\s/]+/.exec(tag)?.[0];
      if (name && !tag.endsWith("/") && hidden.has(name.toLowerCase())) {
        const close = lower.indexOf(`</${name.toLowerCase()}`, at);
        if (close === -1) return;
        at = close;
      } else if (name) {
        yield { type: "open", name, source: tag, isEmpty: tag.endsWith("/") };
      }
    }
  }
}

const patterns = new Map<string, RegExp>();

function getPattern(name: string): RegExp {
  const known = patterns.get(name);
  if (known) return known;
  const made = new RegExp(`\\s${name}\\s?=\\s?(?:"([^"]*)"|'([^']*)')`);
  patterns.set(name, made);
  return made;
}

/** The value of an attribute of an opening tag. */
export function getAttribute(source: string, name: string): string | null {
  const found = getPattern(name).exec(source);
  const value = found && (found[1] ?? found[2]);
  return value == null ? null : decodeEntities(value);
}
