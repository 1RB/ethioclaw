import { router, createCallerFactory } from "./trpc";
import { healthRouter } from "./routers/health";
import { trustclawRouter } from "./routers/trustclaw";
import { conversationRouter } from "./routers/conversation";
import { assistantRouter } from "./routers/assistant";
import { browserRouter } from "./routers/browser";
import { ownKeyRouter } from "./routers/own-key";
import { filesRouter } from "./routers/files";
import { toolkitsRouter } from "./routers/toolkits";

export const appRouter = router({
  health: healthRouter,
  trustclaw: trustclawRouter,
  conversation: conversationRouter,
  assistant: assistantRouter,
  toolkits: toolkitsRouter,
  files: filesRouter,
  browser: browserRouter,
  ownKey: ownKeyRouter,
});

export type AppRouter = typeof appRouter;
export const createCaller = createCallerFactory(appRouter);
