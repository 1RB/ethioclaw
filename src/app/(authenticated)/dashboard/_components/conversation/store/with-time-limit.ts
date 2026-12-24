const LIMIT_MS = 15_000;

/**
 * Gives up on a request that gets no answer, as after a change of networks.
 * The signal alone isn't enough: tRPC keeps a request alive for as long as any
 * other call shares it.
 */
export function withTimeLimit<T>(
  request: (signal: AbortSignal) => Promise<T>,
): Promise<T> {
  const signal = AbortSignal.timeout(LIMIT_MS);
  return Promise.race([
    request(signal),
    new Promise<never>((_, reject) => {
      signal.addEventListener("abort", () => reject(new Error("No answer")), {
        once: true,
      });
    }),
  ]);
}
