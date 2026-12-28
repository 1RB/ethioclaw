/** An ADTS header has 13 bits for the length of its frame. */
const MAX_FRAME_BYTES = 8191 - 7;
/** Over four hours. */
const MAX_SAMPLES = 750_000;
const AAC = 0x40;

interface Box {
  type: string;
  start: number;
  end: number;
}

function* readBoxes(bytes: Buffer, start: number, end: number): Generator<Box> {
  let at = start;
  while (at + 8 <= end) {
    let size = bytes.readUInt32BE(at);
    let header = 8;
    if (size === 1) {
      size = Number(bytes.readBigUInt64BE(at + 8));
      header = 16;
    } else if (size === 0) size = end - at;
    if (size < header || at + size > end) return;
    yield {
      type: bytes.toString("latin1", at + 4, at + 8),
      start: at + header,
      end: at + size,
    };
    at += size;
  }
}

function findBox(bytes: Buffer, parent: Box, path: string[]): Box | null {
  let current: Box | null = parent;
  for (const type of path) {
    if (!current) return null;
    let found: Box | null = null;
    for (const box of readBoxes(bytes, current.start, current.end)) {
      if (box.type !== type) continue;
      found = box;
      break;
    }
    current = found;
  }
  return current;
}

/** How the sound is coded: AudioSpecificConfig, out of the `esds` box. */
function getAacConfig(bytes: Buffer, stsd: Box): Buffer | null {
  const found = bytes
    .subarray(stsd.start, stsd.end)
    .indexOf("esds", 0, "latin1");
  if (found === -1) return null;
  const at = stsd.start + found;
  let next = at + 8;
  const readTag = () => {
    const tag = bytes[next++];
    let length = 0;
    for (let index = 0; index < 4; index++) {
      const byte = bytes[next++]!;
      length = length * 128 + (byte & 0x7f);
      if (byte < 0x80) break;
    }
    return { tag, length };
  };
  if (readTag().tag !== 3) return null;
  const flags = bytes[next + 2]!;
  next += 3;
  if (flags & 0x80) next += 2;
  if (flags & 0x40) next += 1 + bytes[next]!;
  if (flags & 0x20) next += 2;
  if (readTag().tag !== 4 || bytes[next] !== AAC) return null;
  next += 13;
  const config = readTag();
  return config.tag === 5 ? bytes.subarray(next, next + config.length) : null;
}

function makeHeader(config: Buffer): (length: number) => Buffer {
  const objectType = config[0]! >> 3;
  const rate = ((config[0]! & 7) << 1) | (config[1]! >> 7);
  const channels = (config[1]! >> 3) & 15;
  // Its header can only name the first four kinds. The others build on LC.
  const profile = objectType >= 1 && objectType <= 4 ? objectType - 1 : 1;
  return (length) => {
    const size = length + 7;
    return Buffer.from([
      0xff,
      0xf1,
      (profile << 6) | (rate << 2) | (channels >> 2),
      ((channels & 3) << 6) | (size >> 11),
      (size >> 3) & 0xff,
      ((size & 7) << 5) | 0x1f,
      0xfc,
    ]);
  };
}

/**
 * The frames of a track. Null if it isn't sound that can be cut, and "broken" if
 * it is but its tables are wrong.
 */
function readTrack(bytes: Buffer, track: Box): Buffer[] | "broken" | null {
  const handler = findBox(bytes, track, ["mdia", "hdlr"]);
  if (
    !handler ||
    bytes.toString("latin1", handler.start + 8, handler.start + 12) !== "soun"
  ) {
    return null;
  }
  const table = findBox(bytes, track, ["mdia", "minf", "stbl"]);
  if (!table) return null;
  const find = (type: string) => findBox(bytes, table, [type]);
  const [stsd, stsz, stsc] = [find("stsd"), find("stsz"), find("stsc")];
  const wide = find("co64");
  const places = wide ?? find("stco");
  const config = stsd && getAacConfig(bytes, stsd);
  if (!config || config.length < 2 || !stsz || !stsc || !places) return null;

  const toHeader = makeHeader(config);
  const fixedSize = bytes.readUInt32BE(stsz.start + 4);
  const sampleCount = bytes.readUInt32BE(stsz.start + 8);
  const runCount = bytes.readUInt32BE(stsc.start + 4);
  const chunkCount = bytes.readUInt32BE(places.start + 4);
  if (sampleCount === 0) return null;
  if (sampleCount > MAX_SAMPLES) return "broken";

  // All of it is checked before anything is copied.
  const starts: number[] = [];
  const sizes: number[] = [];
  const copy = () =>
    starts.map((start, index) => {
      const size = sizes[index]!;
      return Buffer.concat([
        toHeader(size),
        bytes.subarray(start, start + size),
      ]);
    });
  let run = 0;
  let total = 0;
  for (let chunk = 1; chunk <= chunkCount; chunk++) {
    while (
      run + 1 < runCount &&
      bytes.readUInt32BE(stsc.start + 8 + (run + 1) * 12) <= chunk
    ) {
      run++;
    }
    const perChunk = bytes.readUInt32BE(stsc.start + 12 + run * 12);
    let at = wide
      ? Number(bytes.readBigUInt64BE(wide.start + 8 + (chunk - 1) * 8))
      : bytes.readUInt32BE(places.start + 8 + (chunk - 1) * 4);
    for (let index = 0; index < perChunk; index++) {
      const sample = starts.length;
      if (sample >= sampleCount) return copy();
      const size =
        fixedSize || bytes.readUInt32BE(stsz.start + 12 + sample * 4);
      if (size > MAX_FRAME_BYTES || at + size > bytes.length) return "broken";
      total += size;
      // Its table names the same bytes over and over.
      if (total > bytes.length) return "broken";
      starts.push(at);
      sizes.push(size);
      at += size;
    }
  }
  return starts.length > 0 ? copy() : "broken";
}

/**
 * The sound of a video or recording from a phone, as frames that can be cut
 * anywhere between two of them. Null if it has none or another kind than AAC.
 */
export function getMp4Audio(bytes: Buffer): Buffer[] | null {
  try {
    const all: Box = { type: "", start: 0, end: bytes.length };
    const movie = findBox(bytes, all, ["moov"]);
    if (!movie) return null;
    for (const track of readBoxes(bytes, movie.start, movie.end)) {
      const frames = track.type === "trak" ? readTrack(bytes, track) : null;
      // Going on would let a file have any number of tracks read in vain.
      if (frames) return frames === "broken" ? null : frames;
    }
    return null;
  } catch {
    // An offset that leads outside
    return null;
  }
}
