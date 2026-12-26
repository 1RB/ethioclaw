import { findAddresses } from "./find-addresses";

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

/**
 * The addresses that apps returned in this run. One the model passed in itself,
 * to any of them, doesn't count when it comes back as an echo.
 */
export class AddressBook {
  private readonly found = new Set<string>();
  private readonly asked: string[] = [];

  noteAsked(input: unknown): void {
    this.asked.push(normalize(JSON.stringify(input) ?? ""));
  }

  noteReturned(output: unknown): void {
    for (const address of findAddresses(JSON.stringify(output) ?? "")) {
      if (this.found.size >= MAX_ADDRESSES) return;
      if (!this.isEcho(address)) this.found.add(address);
    }
  }

  has(address: string): boolean {
    return this.found.has(address);
  }

  private isEcho(address: string): boolean {
    const { hostname, pathname, search, hash } = new URL(address);
    const parts = [hostname, pathname, search.slice(1), hash.slice(1)]
      .map(normalize)
      .filter((part) => part.length > 1);
    return this.asked.some((text) => parts.some((part) => text.includes(part)));
  }
}
