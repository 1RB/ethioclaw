"use client";

import { useCallback, useRef, useState } from "react";
import {
  MAX_MESSAGE_IMAGES,
  type OutgoingImage,
} from "~/server/api/routers/conversation/send-message.schema";

const MAX_FILE_SIZE = 25 * 1024 * 1024;
export const IMAGE_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
];

export interface ImageAttachment extends OutgoingImage {
  id: number;
  name: string;
}

/** Hosts such as Vercel reject request bodies over about 4.5 MB in total. */
const SHRINK_ABOVE = 600 * 1024;
const MAX_EDGE = 1600;

async function toOutgoingImage(file: File): Promise<OutgoingImage> {
  const bitmap = await createImageBitmap(file);
  const { width, height } = bitmap;
  if (file.size <= SHRINK_ABOVE && Math.max(width, height) <= MAX_EDGE) {
    bitmap.close();
    return { data: await readAsDataUrl(file), width, height };
  }

  const scale = Math.min(1, MAX_EDGE / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No canvas");
  // JPEG has no transparency, which would otherwise turn black.
  context.fillStyle = "white";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return {
    data: canvas.toDataURL("image/jpeg", 0.82),
    width: canvas.width,
    height: canvas.height,
  };
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Unreadable file"));
    reader.readAsDataURL(file);
  });
}

function getProblem(file: File): string | null {
  if (!IMAGE_TYPES.includes(file.type)) {
    return `${file.name} can't be attached. Use a PNG, JPEG, WebP or GIF image.`;
  }
  if (file.size > MAX_FILE_SIZE) {
    return `${file.name} is over the 25 MB limit.`;
  }
  return null;
}

export interface ImageAttachments {
  images: ImageAttachment[];
  /** How many are still being read and made smaller. */
  pendingCount: number;
  problem: string | null;
  addFiles: (files: File[]) => Promise<void>;
  /** Returns what puts it back. */
  remove: (id: number) => () => void;
  clear: () => void;
}

export function useImageAttachments(): ImageAttachments {
  const [images, setImages] = useState<ImageAttachment[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const [pendingCount, setPendingCount] = useState(0);
  const nextIdRef = useRef(0);
  const countRef = useRef(0);
  countRef.current = images.length + pendingCount;

  const addFiles = useCallback(async (files: File[]) => {
    const problems = files.map(getProblem).filter((p) => p !== null);
    const accepted = files.filter((file) => getProblem(file) === null);
    const room = Math.max(0, MAX_MESSAGE_IMAGES - countRef.current);
    if (accepted.length > room) {
      problems.push(
        `You can attach up to ${MAX_MESSAGE_IMAGES} images at a time.`,
      );
    }

    const taken = accepted.slice(0, room);
    setPendingCount((count) => count + taken.length);
    const results = await Promise.allSettled(
      taken.map(async (file) => ({
        id: nextIdRef.current++,
        ...(await toOutgoingImage(file)),
        name: file.name,
      })),
    );
    setPendingCount((count) => count - taken.length);
    if (results.some((r) => r.status === "rejected")) {
      problems.push("An image couldn't be read. Try adding it again.");
    }
    const added = results.flatMap((r) =>
      r.status === "fulfilled" ? [r.value] : [],
    );
    setImages((prev) => [...prev, ...added].slice(0, MAX_MESSAGE_IMAGES));
    setProblem(problems.length > 0 ? problems.join(" ") : null);
  }, []);

  const latestRef = useRef(images);
  latestRef.current = images;
  const remove = useCallback((id: number) => {
    const index = latestRef.current.findIndex((image) => image.id === id);
    const removed = latestRef.current[index];
    setImages((prev) => prev.filter((image) => image.id !== id));
    setProblem(null);
    return () => {
      if (!removed) return;
      setImages((prev) => {
        const isThere = prev.some((image) => image.id === id);
        if (isThere || prev.length >= MAX_MESSAGE_IMAGES) return prev;
        return [...prev.slice(0, index), removed, ...prev.slice(index)];
      });
    };
  }, []);

  const clear = useCallback(() => {
    setImages([]);
    setProblem(null);
  }, []);

  return { images, pendingCount, problem, addFiles, remove, clear };
}
