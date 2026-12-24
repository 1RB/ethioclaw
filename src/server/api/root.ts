import { router, createCallerFactory } from "./trpc";
import { healthRouter } from "./routers/health";
import { trustclawRouter } from "./routers/trustclaw";
import { assistantRouter } from "./routers/assistant";
import { toolkitsRouter } from "./routers/toolkits";

export const appRouter = router({
  health: healthRouter,
  trustclaw: trustclawRouter,
  assistant: assistantRouter,
  toolkits: toolkitsRouter,
});

export type AppRouter = typeof appRouter;
export const createCaller = createCallerFactory(appRouter);
