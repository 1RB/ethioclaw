import {
  createRecognition,
  describeSpeechError,
  type Recognition,
} from "./speech-recognition";
import { stripMarkdown, toSpeechChunks } from "./to-speech";

const SILENCE_MS = 1_400;
const MAX_EMPTY_TURNS = 3;

export interface VoiceState {
  phase: "listening" | "thinking" | "speaking" | "paused";
  heard: string;
  /** The last spoken reply. It stays up until the person says something. */
  answer: string;
  problem: string | null;
  /** The problem is with hearing them, not with what came of it. */
  isDeaf: boolean;
}

interface VoiceSessionOptions {
  onChange: (change: Partial<VoiceState>) => void;
  onHeard: (text: string) => void;
}

/**
 * One spoken conversation. The microphone and the speaker are never on at the
 * same time, so the assistant can't hear itself.
 */
export class VoiceSession {
  private recognition: Recognition | null = null;
  private silenceTimer: ReturnType<typeof setTimeout> | undefined;
  // Chrome drops the end event of an utterance nothing refers to.
  private utterances: SpeechSynthesisUtterance[] = [];
  private emptyTurns = 0;
  private hasEnded = false;

  constructor(private readonly options: VoiceSessionOptions) {}

  listen() {
    this.release();
    if (this.hasEnded) return;

    const recognition = createRecognition();
    if (!recognition) {
      this.pause("This browser can't turn speech into text.", true);
      return;
    }
    this.recognition = recognition;
    let heard = "";
    let problem: string | null = null;

    recognition.onresult = ({ results }) => {
      if (this.recognition !== recognition) return;
      heard = Array.from(results, (r) => r[0]?.transcript ?? "").join(" ");
      this.options.onChange({ heard });
      clearTimeout(this.silenceTimer);
      this.silenceTimer = setTimeout(() => recognition.stop(), SILENCE_MS);
    };
    recognition.onerror = ({ error }) => {
      problem = describeSpeechError(error);
    };
    recognition.onend = () => {
      if (this.recognition !== recognition) return;
      this.release();
      const text = heard.replace(/\s+/g, " ").trim();
      if (text) {
        this.emptyTurns = 0;
        this.wait();
        this.options.onHeard(text);
      } else if (problem) {
        this.pause(problem, true);
      } else if (++this.emptyTurns < MAX_EMPTY_TURNS) {
        this.listen();
      } else {
        this.emptyTurns = 0;
        this.pause();
      }
    };

    this.options.onChange({ phase: "listening", heard: "", problem: null });
    try {
      recognition.start();
    } catch {
      this.pause(describeSpeechError("unknown"), true);
    }
  }

  /** Sends what was said so far without waiting for silence. */
  finishTurn() {
    if (!this.recognition) return;
    this.emptyTurns = MAX_EMPTY_TURNS;
    this.recognition.stop();
  }

  wait() {
    this.release();
    this.options.onChange({ phase: "thinking", answer: "", problem: null });
  }

  speak(markdown: string) {
    this.release();
    if (this.hasEnded) return;
    this.options.onChange({ answer: stripMarkdown(markdown), heard: "" });

    const chunks = toSpeechChunks(markdown);
    const last = chunks.length - 1;
    if (last < 0 || !("speechSynthesis" in window)) {
      this.listen();
      return;
    }

    this.options.onChange({ phase: "speaking" });
    const utterances = chunks.map((chunk) => {
      const utterance = new SpeechSynthesisUtterance(chunk);
      utterance.lang = navigator.language;
      return utterance;
    });
    this.utterances = utterances;

    const handleDone = () => {
      if (this.utterances === utterances) this.listen();
    };
    utterances[last]?.addEventListener("end", handleDone);
    utterances[last]?.addEventListener("error", handleDone);
    for (const utterance of utterances) {
      window.speechSynthesis.speak(utterance);
    }
  }

  pause(problem: string | null = null, isDeaf = false) {
    this.release();
    this.options.onChange({ phase: "paused", problem, isDeaf });
  }

  end() {
    this.hasEnded = true;
    this.release();
  }

  /** Turns the microphone and the speaker off. */
  private release() {
    clearTimeout(this.silenceTimer);
    const recognition = this.recognition;
    this.recognition = null;
    recognition?.abort();
    this.utterances = [];
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }
}
