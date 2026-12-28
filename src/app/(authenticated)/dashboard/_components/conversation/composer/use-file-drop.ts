"use client";

import { useEffect, useRef, useState } from "react";

export interface DroppedFiles {
  files: File[];
  /** A browser gives a folder like a file, but nothing in it can be read. */
  hasFolder: boolean;
}

function hasFiles(event: DragEvent): boolean {
  return event.dataTransfer?.types.includes("Files") ?? false;
}

function readDrop(transfer: DataTransfer | null): DroppedFiles {
  const items = [...(transfer?.items ?? [])].filter(
    ({ kind }) => kind === "file",
  );
  const files = items.flatMap((item) => {
    const file = item.webkitGetAsEntry()?.isDirectory ? null : item.getAsFile();
    return file ? [file] : [];
  });
  return { files, hasFolder: files.length < items.length };
}

/** Takes files dropped anywhere in the window, which would otherwise open them. */
export function useFileDrop(onDrop: (dropped: DroppedFiles) => void): boolean {
  const [isDragging, setIsDragging] = useState(false);
  const onDropRef = useRef(onDrop);
  onDropRef.current = onDrop;

  useEffect(() => {
    const handleOver = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      setIsDragging(true);
    };
    const handleLeave = (event: DragEvent) => {
      if (event.relatedTarget === null) setIsDragging(false);
    };
    const handleDrop = (event: DragEvent) => {
      setIsDragging(false);
      if (!hasFiles(event) || event.defaultPrevented) return;
      event.preventDefault();
      onDropRef.current(readDrop(event.dataTransfer));
    };
    document.addEventListener("dragover", handleOver);
    document.addEventListener("dragleave", handleLeave);
    document.addEventListener("drop", handleDrop);
    return () => {
      document.removeEventListener("dragover", handleOver);
      document.removeEventListener("dragleave", handleLeave);
      document.removeEventListener("drop", handleDrop);
    };
  }, []);

  return isDragging;
}
