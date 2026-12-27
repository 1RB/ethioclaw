import { router } from "~/server/api/trpc";
import { getOverview } from "./getOverview";
import { listApprovals } from "./listApprovals";
import { getApproval } from "./getApproval";
import { decideApproval } from "./decideApproval";
import { listPanels } from "./listPanels";
import { updatePanel } from "./updatePanel";
import { deletePanel } from "./deletePanel";
import { resolveSuggestion } from "./resolveSuggestion";
import { listCrew } from "./listCrew";
import { saveCrewMember } from "./saveCrewMember";
import { deleteCrewMember } from "./deleteCrewMember";
import { addMemory } from "./addMemory";
import { deleteMemory } from "./deleteMemory";
import { getBriefSchedule } from "./getBriefSchedule";
import { setBriefSchedule } from "./setBriefSchedule";
import { getActivity } from "./getActivity";
import { listChanges } from "./listChanges";
import { listSavedLogins } from "./listSavedLogins";
import { deleteSavedLogin } from "./deleteSavedLogin";
import { getMadePassword } from "./getMadePassword";

export const assistantRouter = router({
  getOverview,
  listApprovals,
  getApproval,
  decideApproval,
  listPanels,
  updatePanel,
  deletePanel,
  resolveSuggestion,
  listCrew,
  saveCrewMember,
  deleteCrewMember,
  addMemory,
  deleteMemory,
  getBriefSchedule,
  setBriefSchedule,
  getActivity,
  listChanges,
  listSavedLogins,
  deleteSavedLogin,
  getMadePassword,
});
