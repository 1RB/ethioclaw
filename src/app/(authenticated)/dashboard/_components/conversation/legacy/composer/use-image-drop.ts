"use client";

import { useState } from "react";

export function useImageDrop(onDrop: (files: File[]) => Promise<void>) {
  const [isDragging, setIsDragging] = useState(false);

  return {
    isDragging,
    dropProps: {
      onDragOver: (e: React.DragEvent) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        setIsDragging(true);
      },
      onDragLeave: (e: React.DragEvent) => {
        const { currentTarget, relatedTarget } = e;
        const isInside =
          relatedTarget instanceof Node &&
          currentTarget.contains(relatedTarget);
        if (!isInside) setIsDragging(false);
      },
      onDrop: (e: React.DragEvent) => {
        setIsDragging(false);
        if (!e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        void onDrop([...e.dataTransfer.files]);
      },
    },
  };
}
