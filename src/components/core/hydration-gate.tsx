"use client";

import { useHydrated } from "./use-hydrated";

interface HydrationGateProps {
  fallback: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Shows the fallback until hydration is done. Prefetched queries can resolve
 * between the server render and hydration, and dates render in the browser's
 * timezone, so either would otherwise make the two disagree.
 */
export function HydrationGate({ fallback, children }: HydrationGateProps) {
  return useHydrated() ? children : fallback;
}
