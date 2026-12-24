"use client";

import { useCallback, useRef, useState } from "react";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_IMAGES = 5;
export const IMAGE_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
];

export interface ImageAttachment {
  id: number;
  url: string;
  name: string;
}

/** Hosts such as Vercel reject request bodies over about 4.5 MB in total. */
const SHRINK_ABOVE = 600 * 1024;
const MAX_EDGE = 1600;

async function toDataUrl(file: File): Promise<string> {
  if (file.size <= SHRINK_ABOVE) return readAsDataUrl(file);

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) return readAsDataUrl(file);
  // JPEG has no transparency, which would otherwise turn black.
  context.fillStyle = "white";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.82);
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
    return `${file.name} is over the 5 MB limit.`;
  }
  return null;
}

export interface ImageAttachments {
  images: ImageAttachment[];
  problem: string | null;
  addFiles: (files: File[]) => Promise<void>;
  remove: (id: number) => void;
  clear: () => void;
}

export function useImageAttachments(): ImageAttachments {
  const [images, setImages] = useState<ImageAttachment[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const nextIdRef = useRef(0);
  const countRef = useRef(0);
  countRef.current = images.length;

  const addFiles = useCallback(async (files: File[]) => {
    const problems = files.map(getProblem).filter((p) => p !== null);
    const accepted = files.filter((file) => getProblem(file) === null);
    const room = Math.max(0, MAX_IMAGES - countRef.current);
    if (accepted.length > room) {
      problems.push(`You can attach up to ${MAX_IMAGES} images at a time.`);
    }

    const results = await Promise.allSettled(
      accepted.slice(0, room).map(async (file) => ({
        id: nextIdRef.current++,
        url: await toDataUrl(file),
        name: file.name,
      })),
    );
    if (results.some((r) => r.status === "rejected")) {
      problems.push("An image couldn't be read. Try adding it again.");
    }
    const added = results.flatMap((r) =>
      r.status === "fulfilled" ? [r.value] : [],
    );
    setImages((prev) => [...prev, ...added].slice(0, MAX_IMAGES));
    setProblem(problems.length > 0 ? problems.join(" ") : null);
  }, []);

  const remove = useCallback((id: number) => {
    setImages((prev) => prev.filter((image) => image.id !== id));
    setProblem(null);
  }, []);

  const clear = useCallback(() => {
    setImages([]);
    setProblem(null);
  }, []);

  return { images, problem, addFiles, remove, clear };
}
