"use client";

import { useEffect, useRef } from "react";

/** The same words whether or not there is an account. */
export function ResetSent({ email }: { email: string }) {
  const ref = useRef<HTMLDivElement>(null);

  // The button that was pressed is gone, and this gets read out
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);

  return (
    <div ref={ref} tabIndex={-1} className="space-y-1 pb-2 outline-none">
      <p className="font-medium break-words">{email}</p>
      <p>If that email has an account, a link is on its way. Check spam too.</p>
    </div>
  );
}
