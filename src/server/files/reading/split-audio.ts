import { FileError } from "../file-error";
import { getMp4Audio } from "./get-mp4-audio";

const MB = 1024 * 1024;
const PART_BYTES = 4 * MB;
const MAX_WHOLE_BYTES = 20 * MB;
const MAX_PARTS = 15;

function joinFrames(frames: Buffer[]): Buffer[] {
  const parts: Buffer[] = [];
  let current: Buffer[] = [];
  let length = 0;
  for (const frame of frames) {
    if (length + frame.length > PART_BYTES) {
      parts.push(Buffer.concat(current));
      current = [];
      length = 0;
    }
    current.push(frame);
    length += frame.length;
  }
  if (current.length > 0) parts.push(Buffer.concat(current));
  return parts;
}

/** An MP3 can be cut anywhere: a player looks for the next frame by itself. */
function cut(bytes: Buffer): Buffer[] {
  const parts: Buffer[] = [];
  for (let at = 0; at < bytes.length; at += PART_BYTES) {
    parts.push(bytes.subarray(at, at + PART_BYTES));
  }
  return parts;
}

/** The sound of a recording or video in parts that can be sent to be written down. */
export function splitAudio(bytes: Buffer, mediaType: string): Buffer[] {
  const isMp4 = bytes.toString("latin1", 4, 8) === "ftyp";
  const frames = isMp4 ? getMp4Audio(bytes) : null;
  const parts = frames
    ? joinFrames(frames)
    : mediaType === "audio/mpeg" && bytes.length > PART_BYTES
      ? cut(bytes)
      : [bytes];
  if (parts.length > MAX_PARTS || parts[0]!.length > MAX_WHOLE_BYTES) {
    throw new FileError("That recording is too long to be written down.");
  }
  return parts;
}
