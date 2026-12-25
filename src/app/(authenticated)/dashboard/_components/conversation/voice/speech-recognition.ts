interface RecognitionResultEvent extends Event {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultList;
}

interface RecognitionErrorEvent extends Event {
  readonly error: string;
}

/** The part of the Web Speech API we use. TypeScript's DOM types lack it. */
export interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: RecognitionResultEvent) => void) | null;
  onerror: ((event: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  onspeechstart: (() => void) | null;
  onspeechend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};

function getConstructor() {
  const speechWindow = window as SpeechWindow;
  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
}

export function isSpeechRecognitionSupported(): boolean {
  return getConstructor() !== undefined;
}

export function createRecognition(): Recognition | null {
  const Constructor = getConstructor();
  if (!Constructor) return null;
  const recognition = new Constructor();
  recognition.lang = navigator.language;
  recognition.interimResults = true;
  // Android repeats earlier words in every result when this is on.
  recognition.continuous = !/android/i.test(navigator.userAgent);
  return recognition;
}

/** Null for errors that only mean nobody spoke, or that we stopped it. */
export function describeSpeechError(code: string): string | null {
  switch (code) {
    case "no-speech":
    case "aborted":
      return null;
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone access is blocked. Allow it in your browser's site settings, then try again.";
    case "audio-capture":
      return "No microphone was found.";
    case "network":
      return "Speech recognition can't be reached right now.";
    default:
      return "Speech recognition stopped working. Try again.";
  }
}
