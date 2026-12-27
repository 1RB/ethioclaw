import { inflateRawSync } from "node:zlib";
import { FileError } from "../file-error";
import { ReadingTime } from "./reading-time";

const MAX_ENTRIES = 10_000;
const MAX_ENTRY_BYTES = 60 * 1024 * 1024;
/** Of everything that is unpacked from one archive, however it is packed. */
const MAX_TOTAL_BYTES = 150 * 1024 * 1024;

const END = 0x06054b50;
const END_LENGTH = 22;
const CENTRAL = 0x02014b50;
const LOCAL = 0x04034b50;
const MAX_COMMENT = 0xffff;

const BROKEN = "That archive is damaged and can't be opened.";

export interface ZipEntry {
  name: string;
  /** Unpacked, as the archive claims. */
  size: number;
  isEncrypted: boolean;
  method: number;
  packedSize: number;
  offset: number;
}

function findEnd(bytes: Buffer): number {
  const last = bytes.length - END_LENGTH;
  for (let at = last; at >= Math.max(0, last - MAX_COMMENT); at--) {
    if (bytes.readUInt32LE(at) === END) return at;
  }
  throw new FileError(BROKEN);
}

function readEntries(bytes: Buffer): ZipEntry[] {
  const end = findEnd(bytes);
  const count = bytes.readUInt16LE(end + 10);
  let at = bytes.readUInt32LE(end + 16);
  if (at === 0xffffffff || count > MAX_ENTRIES) {
    throw new FileError("That archive has too much in it to be opened.");
  }
  const entries: ZipEntry[] = [];
  for (let index = 0; index < count; index++) {
    if (bytes.readUInt32LE(at) !== CENTRAL) throw new FileError(BROKEN);
    const flags = bytes.readUInt16LE(at + 8);
    const nameEnd = at + 46 + bytes.readUInt16LE(at + 28);
    entries.push({
      name: bytes.toString(flags & 0x800 ? "utf8" : "latin1", at + 46, nameEnd),
      size: bytes.readUInt32LE(at + 24),
      isEncrypted: (flags & 1) === 1,
      method: bytes.readUInt16LE(at + 10),
      packedSize: bytes.readUInt32LE(at + 20),
      offset: bytes.readUInt32LE(at + 42),
    });
    at = nameEnd + bytes.readUInt16LE(at + 30) + bytes.readUInt16LE(at + 32);
  }
  return entries;
}

/** Reads a zip in memory, and stops one that unpacks to far more than it is. */
export class ZipReader {
  /** For everything that is read out of it. */
  readonly time = new ReadingTime();
  readonly entries: ZipEntry[];
  private readonly byName: Map<string, ZipEntry>;
  private left = MAX_TOTAL_BYTES;

  constructor(private readonly bytes: Buffer) {
    try {
      this.entries = readEntries(bytes);
    } catch (error) {
      // An offset that leads outside.
      throw error instanceof FileError ? error : new FileError(BROKEN);
    }
    this.byName = new Map(this.entries.map((entry) => [entry.name, entry]));
  }

  has(name: string): boolean {
    return this.byName.has(name);
  }

  /** Null if there is no such entry. */
  read(name: string): Buffer | null {
    this.time.look();
    const entry = this.byName.get(name);
    if (!entry) return null;
    if (entry.isEncrypted) {
      throw new FileError("It is locked with a password.");
    }
    try {
      const content = this.unpack(entry);
      this.left -= content.length;
      return content;
    } catch (error) {
      if (error instanceof FileError) throw error;
      const isTooLarge =
        error instanceof Error &&
        "code" in error &&
        error.code === "ERR_BUFFER_TOO_LARGE";
      throw new FileError(
        isTooLarge ? "It unpacks to more than can be opened." : BROKEN,
      );
    }
  }

  /** For parts of a document. "" if there is no such entry. */
  readText(name: string): string {
    return this.read(name)?.toString("utf8") ?? "";
  }

  private unpack({ offset, packedSize, method }: ZipEntry): Buffer {
    const { bytes } = this;
    if (bytes.readUInt32LE(offset) !== LOCAL) throw new FileError(BROKEN);
    const start =
      offset +
      30 +
      bytes.readUInt16LE(offset + 26) +
      bytes.readUInt16LE(offset + 28);
    const packed = bytes.subarray(start, start + packedSize);
    if (packed.length < packedSize) throw new FileError(BROKEN);
    const limit = Math.min(MAX_ENTRY_BYTES, this.left);
    if (method === 0) {
      if (packed.length > limit) {
        throw new FileError("It unpacks to more than can be opened.");
      }
      return packed;
    }
    if (method !== 8) {
      throw new FileError("It is packed in a way that can't be opened.");
    }
    // Never by the size it claims: a small file can hold gigabytes of zeros.
    return packed.length === 0
      ? packed
      : inflateRawSync(packed, { maxOutputLength: Math.max(1, limit) });
  }
}
