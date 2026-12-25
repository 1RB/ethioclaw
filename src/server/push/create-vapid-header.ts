import { sign } from "node:crypto";
import type { VapidKeys } from "./read-vapid-keys";

/** RFC 8292 allows at most 24 hours. */
const LIFETIME_SECONDS = 12 * 60 * 60;

const encode = (value: Record<string, string | number>) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");

/** The Authorization header that proves to a push service who is sending. */
export function createVapidHeader(endpoint: string, keys: VapidKeys): string {
  const unsigned = [
    encode({ typ: "JWT", alg: "ES256" }),
    encode({
      aud: new URL(endpoint).origin,
      exp: Math.floor(Date.now() / 1000) + LIFETIME_SECONDS,
      sub: keys.subject,
    }),
  ].join(".");
  const signature = sign("sha256", Buffer.from(unsigned), {
    key: keys.privateKey,
    dsaEncoding: "ieee-p1363",
  }).toString("base64url");
  return `vapid t=${unsigned}.${signature}, k=${keys.publicKey}`;
}
