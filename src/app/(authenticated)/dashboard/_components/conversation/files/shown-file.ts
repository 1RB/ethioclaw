import type { ThreadPart } from "~/server/api/routers/conversation/thread-message";

/** Anything in the thread that isn't words. Older pictures have no file of their own. */
export type ShownFile = Extract<ThreadPart, { type: "image" | "file" }>;

const PICTURE = /^image\/(png|jpeg|gif|webp)$/;

export function isPictureType(mediaType: string): boolean {
  return PICTURE.test(mediaType);
}

export function isPicture(file: ShownFile): boolean {
  return file.type === "image" || isPictureType(file.mediaType);
}

export function isVideo(file: ShownFile): boolean {
  return file.type === "file" && file.mediaType.startsWith("video/");
}

export function isAudio(file: ShownFile): boolean {
  return file.type === "file" && file.mediaType.startsWith("audio/");
}
