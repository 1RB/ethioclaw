import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import { ZodError } from "zod";
import { auth } from "~/server/auth";
import { db } from "~/server/clients/db";
import { INSTANCE_HEADER } from "./instance-header";

/** Whether the request is meant for an instance that isn't this user's. */
async function isForOtherInstance(
  headers: Headers,
  userId: string,
): Promise<boolean> {
  const expectedId = headers.get(INSTANCE_HEADER);
  if (expectedId === null) return false;
  const instance = await db.composioClawInstance.findUnique({
    where: { userId },
    select: { id: true },
  });
  return instance?.id !== expectedId;
}

// Context creation
export const createTRPCContext = async (opts: { headers: Headers }) => {
  const session = await auth.api.getSession({ headers: opts.headers });

  return {
    headers: opts.headers,
    session,
    // Once for all the calls of a batch
    isForOtherInstance:
      session !== null &&
      (await isForOtherInstance(opts.headers, session.user.id)),
  };
};

// tRPC initialization
const t = initTRPC.context<typeof createTRPCContext>().create({
  transformer: superjson,
  sse: {
    maxDurationMs: 50_000, // Close gracefully before Vercel's serverless function timeout
    ping: {
      enabled: true,
      intervalMs: 15_000,
    },
    client: {
      reconnectAfterInactivityMs: 20_000,
    },
  },
  errorFormatter({ shape, error }) {
    return {
      ...shape,
      data: {
        ...shape.data,
        zodError:
          error.cause instanceof ZodError ? error.cause.flatten() : null,
      },
    };
  },
});

export const createCallerFactory = t.createCallerFactory;
export const router = t.router;

const authMiddleware = t.middleware(async ({ next, ctx }) => {
  if (!ctx.session) {
    throw new TRPCError({ code: "UNAUTHORIZED" });
  }
  // Only this has the code, since the app starts over when it gets it.
  if (ctx.isForOtherInstance) {
    throw new TRPCError({
      code: "PRECONDITION_FAILED",
      message: "Someone else signed in. Reload to go on.",
    });
  }

  return next({
    ctx: {
      ...ctx,
      session: ctx.session,
    },
  });
});

/** Public procedure - session may be null. Use for unauthenticated endpoints. */
export const publicProcedure = t.procedure;

/** Protected procedure - session guaranteed. Throws UNAUTHORIZED if no session, and PRECONDITION_FAILED if another account signed in since. */
export const protectedProcedure = t.procedure.use(authMiddleware);
