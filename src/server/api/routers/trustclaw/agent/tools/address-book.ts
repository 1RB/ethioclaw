import { findAddresses } from "./find-addresses";
import { findCodes } from "./find-codes";

const MAX_ADDRESSES = 5_000;
const MAX_ROUNDS = 3;

/** The same text, however it was encoded or written. */
function normalize(text: string): string {
  let current = text;
  for (let round = 0; round < MAX_ROUNDS; round++) {
    // One by one, since a stray % would otherwise keep all of it encoded.
    current = current
      .replace(/(?:%[0-9a-f]{2})+/gi, (code) => {
        try {
          return decodeURIComponent(code);
        } catch {
          return code;
        }
      })
      .replace(/\\+u([0-9a-f]{4})/gi, (_, code: string) =>
        String.fromCharCode(parseInt(code, 16)),
      );
  }
  return current.toLowerCase();
}

/** Without the spaces and the "G-" that a site may leave out in its field. */
const plain = (code: string) =>
  code
    .toUpperCase()
    .replace(/^[A-Z]{1,3}-/, "")
    .replace(/[ -]/g, "");

/**
 * The addresses that apps returned in this run. One the model passed in itself,
 * to any of them, doesn't count when it comes back as an echo.
 */
export class AddressBook {
  private readonly found = new Set<string>();
  /** By code, who sent it. */
  private readonly codes = new Map<string, Set<string>>();
  private readonly asked: string[] = [];

  noteAsked(input: unknown): void {
    this.asked.push(normalize(JSON.stringify(input) ?? ""));
  }

  noteReturned(output: unknown): void {
    const text = JSON.stringify(output) ?? "";
    for (const { code, sender } of findCodes(output)) {
      if (this.codes.size >= MAX_ADDRESSES) break;
      const isAsked = this.asked.some((asked) =>
        asked.includes(code.toLowerCase()),
      );
      if (isAsked || !sender) continue;
      const senders = this.codes.get(plain(code)) ?? new Set();
      this.codes.set(plain(code), senders.add(sender));
    }
    for (const address of findAddresses(text)) {
      if (this.found.size >= MAX_ADDRESSES) return;
      if (!this.isEcho(address)) this.found.add(address);
    }
  }

  has(address: string): boolean {
    return this.found.has(address);
  }

  /** Who sent the messages with this code that an app returned, such as emails. */
  getSenders(code: string): string[] {
    return [...(this.codes.get(plain(code)) ?? [])];
  }

  private isEcho(address: string): boolean {
    const { hostname, pathname, search, hash } = new URL(address);
    const parts = [hostname, pathname, search.slice(1), hash.slice(1)]
      .map(normalize)
      .filter((part) => part.length > 1);
    return this.asked.some((text) => parts.some((part) => text.includes(part)));
  }
}
