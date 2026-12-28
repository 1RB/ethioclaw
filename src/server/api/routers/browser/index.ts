import { router } from "~/server/api/trpc";
import { act } from "./act";
import { getStill } from "./getStill";
import { handBack } from "./handBack";
import { listSites } from "./listSites";
import { signOut } from "./signOut";
import { takeOver } from "./takeOver";

export const browserRouter = router({
  takeOver,
  act,
  handBack,
  getStill,
  listSites,
  signOut,
});
