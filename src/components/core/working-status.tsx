"use client";

import { useEffect, useState } from "react";

/**
 * Says to a screen reader what is being done. It stays for as long as the work
 * does and starts out empty, because a region that comes in with its text is
 * often not read.
 */
export function WorkingStatus({ label }: { label: string }) {
  const [text, setText] = useState("");
  useEffect(() => setText(label), [label]);

  return (
    <span role="status" className="sr-only">
      {text}
    </span>
  );
}
