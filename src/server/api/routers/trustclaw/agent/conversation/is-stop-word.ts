const STOP_WORD = /^(?:stop|cancel|wait|hold on|never ?mind)[\s.!…]*$/i;

/** Whether a message says nothing but stop. */
export function isStopWord(text: string): boolean {
  return STOP_WORD.test(text.trim());
}
