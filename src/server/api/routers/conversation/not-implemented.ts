import { TRPCError } from "@trpc/server";

export function notImplemented(name: string): TRPCError {
  return new TRPCError({
    code: "NOT_IMPLEMENTED",
    message: `${name} is not built yet`,
  });
}
