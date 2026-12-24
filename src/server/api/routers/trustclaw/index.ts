import { router } from "~/server/api/trpc";
import { getInstance } from "./getInstance";
import { getStatus } from "./getStatus";
import { updateSettings } from "./updateSettings";
import { deleteInstance } from "./deleteInstance";
import { startAgain } from "./startAgain";
import { updateIdentity } from "./updateIdentity";
import { linkTelegram } from "./linkTelegram";
import { unlinkTelegram } from "./unlinkTelegram";
import { getCronJobs } from "./getCronJobs";
import { toggleCronJob } from "./toggleCronJob";
import { deleteCronJob } from "./deleteCronJob";
import { getMemories } from "./getMemories";
import { checkConnectionStatus } from "./checkConnectionStatus";

import { getUsage } from "./getUsage";
import { getTodayUsage } from "./getTodayUsage";

export const trustclawRouter = router({
  getInstance,
  getStatus,
  updateSettings,
  deleteInstance,
  startAgain,
  updateIdentity,
  linkTelegram,
  unlinkTelegram,
  getCronJobs,
  toggleCronJob,
  deleteCronJob,
  getMemories,
  checkConnectionStatus,
  getUsage,
  getTodayUsage,
});
