import moment from "moment";
import { env } from "~/env";
import { askApp } from "../ask-app";
import { presign } from "./presign";
import { workerSignOutput } from "~/app/api/worker/files/route.schema";
import type { StorageRequest } from "./storage-request.schema";

const REQUEST_SECONDS = 15 * 60;
/** To begin with it. Each address is asked for right before it is used. */
const UPLOAD_SECONDS = 10 * 60;
/** The same address for a while, so that a browser finds it in its cache. */
const SHARED_MINUTES = 10;

/**
 * An address for one request to the bucket. Null if there is no bucket, and files
 * are in the database. The worker has no keys, so it asks the app.
 */
export async function getStorageUrl(
  request: StorageRequest,
): Promise<string | null> {
  if (env.IS_WORKER === "true") {
    const { url } = workerSignOutput.parse(
      await askApp({ action: "sign", request }),
    );
    return url;
  }
  const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET } =
    env;
  if (
    !R2_ACCOUNT_ID ||
    !R2_ACCESS_KEY_ID ||
    !R2_SECRET_ACCESS_KEY ||
    !R2_BUCKET
  ) {
    return null;
  }
  const serve = request.method === "GET" ? request.serve : undefined;
  const now = moment.utc().startOf("second");
  return presign({
    method: request.method,
    host: `${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    path: `/${R2_BUCKET}/${request.key}`,
    region: "auto",
    accessKeyId: R2_ACCESS_KEY_ID,
    secretAccessKey: R2_SECRET_ACCESS_KEY,
    signedAt: serve
      ? now
          .startOf("minute")
          .subtract(now.minute() % SHARED_MINUTES, "minutes")
          .toDate()
      : now.toDate(),
    expiresInSeconds:
      request.method === "PUT"
        ? UPLOAD_SECONDS
        : serve
          ? 2 * SHARED_MINUTES * 60
          : REQUEST_SECONDS,
    ...(request.method === "PUT" && {
      headers: {
        "content-type": request.mediaType,
        "content-length": String(request.size),
      },
    }),
    ...(serve && {
      query: {
        "response-content-type": serve.mediaType,
        "response-content-disposition": serve.disposition,
        "response-cache-control": "private, max-age=86400",
      },
    }),
  });
}
