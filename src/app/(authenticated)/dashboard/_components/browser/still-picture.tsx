"use client";

import { useState } from "react";
import Image from "next/image";
import type { RouterOutputs } from "~/clients/trpc";
import { getLiveView } from "./live-views";

interface StillPictureProps {
  messageId: string;
  still: NonNullable<RouterOutputs["browser"]["getStill"]>;
}

/** The last page of a reply, over whatever was drawn there live. */
export function StillPicture({ messageId, still }: StillPictureProps) {
  const [isBroken, setIsBroken] = useState(false);
  if (isBroken) return null;
  return (
    <Image
      src={`/api/browser/still/${encodeURIComponent(messageId)}?v=${still.updatedAt.getTime()}`}
      alt=""
      fill
      unoptimized
      draggable={false}
      onLoad={() => getLiveView(messageId).forgetFrame()}
      onError={() => setIsBroken(true)}
      className="object-contain"
    />
  );
}
