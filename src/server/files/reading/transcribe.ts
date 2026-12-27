import { workerTranscribeOutput } from "~/app/api/worker/files/route.schema";
import { env } from "~/env";
import { askApp } from "../ask-app";
import { readFile } from "../read-file";
import { runWorkersAi } from "../run-workers-ai";
import { whisperOutput } from "../workers-ai.schema";
import { splitAudio } from "./split-audio";

const MODEL = "@cf/openai/whisper-large-v3-turbo";
const AT_ONCE = 4;

export interface Transcript {
  text: string;
  seconds: number;
}

async function transcribePart(part: Buffer): Promise<Transcript | null> {
  const answer = await runWorkersAi(MODEL, {
    audio: part.toString("base64"),
    // Whisper makes up sentences where nobody speaks.
    vad_filter: true,
    condition_on_previous_text: false,
  });
  if (answer === null) return null;
  const { result } = whisperOutput.parse(answer);
  return {
    text: result.text.trim(),
    seconds: result.transcription_info?.duration ?? 0,
  };
}

/**
 * What is said in a stored recording or video. Null if nothing is set up for it.
 * Throws a FileError if it is too long.
 */
export async function transcribe(
  instanceId: string,
  fileId: string,
): Promise<Transcript | null> {
  if (env.IS_WORKER === "true") {
    return workerTranscribeOutput.parse(
      await askApp({ action: "transcribe", instanceId, fileId }),
    );
  }
  if (!env.CLOUDFLARE_ACCOUNT_ID || !env.CLOUDFLARE_AI_TOKEN) return null;
  const { bytes, mediaType } = await readFile(instanceId, fileId);
  const parts = splitAudio(bytes, mediaType);
  const done: Transcript[] = [];
  for (let at = 0; at < parts.length; at += AT_ONCE) {
    const texts = await Promise.all(
      parts.slice(at, at + AT_ONCE).map(transcribePart),
    );
    done.push(...texts.flatMap((text) => text ?? []));
  }
  return {
    text: done
      .map(({ text }) => text)
      .join(" ")
      .trim(),
    seconds: done.reduce((sum, { seconds }) => sum + seconds, 0),
  };
}
