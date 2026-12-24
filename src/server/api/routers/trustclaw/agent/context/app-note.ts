const TAG = /<(\/?)\s*app-note/gi;

/** Something the app tells the model, as opposed to what the user wrote. */
export function appNote(text: string): string {
  return `<app-note>${escapeAppNote(text)}</app-note>`;
}

/** So that text from outside, which people paste, can't pass for a note. */
export function escapeAppNote(text: string): string {
  return text.replace(TAG, "<$1 app-note");
}
