import { router } from "~/server/api/trpc";
import { getToolkits } from "./getToolkits";
import { getAuthLink } from "./getAuthLink";
import { finishConnect } from "./finishConnect";
import { disconnect } from "./disconnect";
import { disconnectAll } from "./disconnectAll";
import { getStillConnected } from "./getStillConnected";

export const toolkitsRouter = router({
  getToolkits,
  getAuthLink,
  finishConnect,
  disconnect,
  disconnectAll,
  getStillConnected,
});
