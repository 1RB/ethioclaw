import { router } from "~/server/api/trpc";
import { history } from "./history";
import { changes } from "./changes";
import { edit } from "./edit";
import { unsend } from "./unsend";
import { restore } from "./restore";
import { react } from "./react";
import { retry } from "./retry";
import { answer } from "./answer";
import { stop } from "./stop";
import { composing } from "./composing";
import { markRead } from "./markRead";
import { search } from "./search";
import { versions } from "./versions";
import { steps } from "./steps";
import { pushStatus } from "./pushStatus";
import { pushTarget } from "./pushTarget";
import { subscribePush } from "./subscribePush";
import { unsubscribePush } from "./unsubscribePush";

export const conversationRouter = router({
  history,
  changes,
  edit,
  unsend,
  restore,
  react,
  retry,
  answer,
  stop,
  composing,
  markRead,
  search,
  versions,
  steps,
  pushStatus,
  pushTarget,
  subscribePush,
  unsubscribePush,
});
