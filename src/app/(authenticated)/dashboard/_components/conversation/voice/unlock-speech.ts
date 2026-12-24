/** iOS only lets a page speak later if it first spoke during a tap. */
export function unlockSpeech() {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.speak(new SpeechSynthesisUtterance(""));
}
