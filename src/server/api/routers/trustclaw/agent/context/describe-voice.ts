import type { FileInfo } from "~/server/files/file-info";
import { escapeAppNote } from "./app-note";
import { describeFile } from "./describe-file";

const MAX_CHARS = 20_000;

/** A voice message of theirs, which counts like one they typed. */
export function describeVoice(file: FileInfo, text: string): string {
  const said = escapeAppNote(text.slice(0, MAX_CHARS));
  const rest =
    text.length > MAX_CHARS ? "\n[It goes on. read_file has the rest.]" : "";
  return `${describeFile(file, "A voice message. They said, as far as it was understood:")}\n${said}${rest}`;
}
