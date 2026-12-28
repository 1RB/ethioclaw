"use client";

import { useState } from "react";
import type { BubbleShape } from "../message/bubble-shape";
import { AudioCard } from "./audio-card";
import { FileCard } from "./file-card";
import { MediaViewer } from "./media-viewer";
import { PictureGrid } from "./picture-grid";
import { isAudio, isPicture, isVideo, type ShownFile } from "./shown-file";

interface MessageFilesProps extends BubbleShape {
  files: ShownFile[];
}

/** What a message has besides words: its pictures together, then a card for each file. */
export function MessageFiles({
  files,
  side,
  joinsAbove,
  joinsBelow,
}: MessageFilesProps) {
  const [opened, setOpened] = useState<ShownFile | null>(null);
  const pictures = files.filter(isPicture);
  const cards = files.flatMap((file) =>
    file.type === "file" && !isPicture(file) ? [file] : [],
  );
  const media = [...pictures, ...cards.filter(isVideo)];

  return (
    <>
      {pictures.length > 0 && (
        <PictureGrid
          pictures={pictures}
          side={side}
          joinsAbove={joinsAbove}
          joinsBelow={joinsBelow || cards.length > 0}
          onOpen={setOpened}
        />
      )}
      {cards.map((file, i) => {
        const shape = {
          side,
          joinsAbove: joinsAbove || i > 0 || pictures.length > 0,
          joinsBelow: joinsBelow || i < cards.length - 1,
        };
        return isAudio(file) ? (
          <AudioCard key={file.fileId} file={file} {...shape} />
        ) : (
          <FileCard
            key={file.fileId}
            file={file}
            onOpen={isVideo(file) ? () => setOpened(file) : undefined}
            {...shape}
          />
        );
      })}
      {media.length > 0 && (
        <MediaViewer
          items={media}
          opened={opened}
          onClose={() => setOpened(null)}
        />
      )}
    </>
  );
}
