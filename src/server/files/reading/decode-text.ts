/** Enough to tell, and an odd byte further on does no harm. */
const PROBE_BYTES = 64 * 1024;
const MAX_CONTROL_SHARE = 0.02;

function looksBinary(bytes: Buffer): boolean {
  const probe = bytes.subarray(0, PROBE_BYTES);
  let controls = 0;
  for (const byte of probe) {
    if (byte === 0) return true;
    if (byte < 32 && ![9, 10, 12, 13, 27].includes(byte)) controls++;
  }
  return controls > probe.length * MAX_CONTROL_SHARE;
}

/** The text in a file, whatever it is encoded in. Null if it isn't text. */
export function decodeText(bytes: Buffer): string | null {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) {
    return new TextDecoder("utf-16le").decode(bytes);
  }
  if (bytes[0] === 0xfe && bytes[1] === 0xff) {
    return new TextDecoder("utf-16be").decode(bytes);
  }
  if (looksBinary(bytes)) return null;
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}
