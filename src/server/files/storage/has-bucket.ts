import { env } from "~/env";

/** Whether files go to a bucket. Only the app knows: the worker has no keys. */
export function hasBucket(): boolean {
  return (
    !!env.R2_ACCOUNT_ID &&
    !!env.R2_ACCESS_KEY_ID &&
    !!env.R2_SECRET_ACCESS_KEY &&
    !!env.R2_BUCKET
  );
}
