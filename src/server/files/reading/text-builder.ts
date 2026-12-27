/** Much more than anyone reads, and little enough to keep in the database. */
export const MAX_TEXT_CHARS = 1_000_000;

/** The most that Excel keeps in one cell. */
const MAX_CELL_CHARS = 32_767;

export const cutCell = (text: string) => text.slice(0, MAX_CELL_CHARS);

const CUT = "\n\n[It goes on, but only this much can be read.]";

/** Puts a text together and stops where it gets too long. */
export class TextBuilder {
  private readonly pieces: string[] = [];
  private length = 0;

  get isFull(): boolean {
    return this.length >= MAX_TEXT_CHARS;
  }

  add(text: string): void {
    if (this.isFull || !text) return;
    this.pieces.push(text.slice(0, MAX_TEXT_CHARS - this.length));
    this.length += text.length;
  }

  toString(): string {
    const text = this.pieces
      .join("")
      .split("\n")
      .map((line) => line.trimEnd())
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
    return this.isFull ? text + CUT : text;
  }
}
