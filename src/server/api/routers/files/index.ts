import { router } from "~/server/api/trpc";
import { discardUpload } from "./discardUpload";
import { finishUpload } from "./finishUpload";
import { getLimits } from "./getLimits";
import { prepareUpload } from "./prepareUpload";

export const filesRouter = router({
  getLimits,
  prepareUpload,
  finishUpload,
  discardUpload,
});
