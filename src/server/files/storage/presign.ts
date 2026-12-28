import { createHash, createHmac } from "node:crypto";
import moment from "moment";

export interface PresignParams {
  method: "GET" | "PUT" | "DELETE";
  host: string;
  /** As it is, not encoded. Starts with a slash. */
  path: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  signedAt: Date;
  expiresInSeconds: number;
  /** Whoever uses the address has to send exactly these too. Lower-case names. */
  headers?: Record<string, string>;
  query?: Record<string, string>;
}

/** Everything but A-Z a-z 0-9 - . _ ~ */
function encode(text: string): string {
  return encodeURIComponent(text).replace(
    /[!'()*]/g,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

function sortByName(entries: [string, string][]): [string, string][] {
  return entries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
}

function hmac(key: string | Buffer, text: string): Buffer {
  return createHmac("sha256", key).update(text).digest();
}

/**
 * An address that allows one request to S3 storage for a while, signed with AWS
 * Signature Version 4 in the query:
 * https://docs.aws.amazon.com/AmazonS3/latest/API/sigv4-query-string-auth.html
 */
export function presign({
  method,
  host,
  path,
  region,
  accessKeyId,
  secretAccessKey,
  signedAt,
  expiresInSeconds,
  headers = {},
  query = {},
}: PresignParams): string {
  const time = moment.utc(signedAt).format("YYYYMMDD[T]HHmmss[Z]");
  const day = time.slice(0, 8);
  const scope = `${day}/${region}/s3/aws4_request`;
  const signed = sortByName(Object.entries({ ...headers, host }));
  const signedNames = signed.map(([name]) => name).join(";");

  const search = sortByName(
    Object.entries({
      ...query,
      "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
      "X-Amz-Credential": `${accessKeyId}/${scope}`,
      "X-Amz-Date": time,
      "X-Amz-Expires": String(expiresInSeconds),
      "X-Amz-SignedHeaders": signedNames,
    }).map(([name, value]): [string, string] => [encode(name), encode(value)]),
  )
    .map(([name, value]) => `${name}=${value}`)
    .join("&");
  const encodedPath = path.split("/").map(encode).join("/");

  const request = [
    method,
    encodedPath,
    search,
    ...signed.map(([name, value]) => `${name}:${value.trim()}`),
    "",
    signedNames,
    "UNSIGNED-PAYLOAD",
  ].join("\n");
  const toSign = [
    "AWS4-HMAC-SHA256",
    time,
    scope,
    createHash("sha256").update(request).digest("hex"),
  ].join("\n");
  const key = [region, "s3", "aws4_request"].reduce<Buffer>(
    hmac,
    hmac(`AWS4${secretAccessKey}`, day),
  );
  const signature = hmac(key, toSign).toString("hex");
  return `https://${host}${encodedPath}?${search}&X-Amz-Signature=${signature}`;
}
