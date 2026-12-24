export const TOO_MANY = "Too many tries. Wait a minute, then try again.";

const LIMIT_MS = 20_000;

/** For every request about an account. */
export const getRequestOptions = () => ({
  signal: AbortSignal.timeout(LIMIT_MS),
});
