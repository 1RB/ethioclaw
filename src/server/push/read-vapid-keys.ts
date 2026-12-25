import {
  createECDH,
  createPrivateKey,
  timingSafeEqual,
  type KeyObject,
} from "node:crypto";

export interface VapidSettings {
  publicKey?: string;
  privateKey?: string;
  subject?: string;
}

export interface VapidKeys {
  /** base64url of the uncompressed point, as browsers subscribe with it. */
  publicKey: string;
  privateKey: KeyObject;
  /** How a push service can reach whoever runs this server. */
  subject: string;
}

/** Null unless all three are set. Throws if the two keys aren't a pair. */
export function readVapidKeys({
  publicKey,
  privateKey,
  subject,
}: VapidSettings): VapidKeys | null {
  if (!publicKey || !privateKey || !subject) return null;

  const point = Buffer.from(publicKey, "base64url");
  const pair = createECDH("prime256v1");
  pair.setPrivateKey(Buffer.from(privateKey, "base64url"));
  const expected = pair.getPublicKey();
  if (point.length !== expected.length || !timingSafeEqual(point, expected)) {
    throw new Error("VAPID_PUBLIC_KEY doesn't belong to VAPID_PRIVATE_KEY");
  }

  return {
    publicKey: point.toString("base64url"),
    privateKey: createPrivateKey({
      format: "jwk",
      key: {
        kty: "EC",
        crv: "P-256",
        x: point.subarray(1, 33).toString("base64url"),
        y: point.subarray(33).toString("base64url"),
        d: pair.getPrivateKey().toString("base64url"),
      },
    }),
    subject,
  };
}
