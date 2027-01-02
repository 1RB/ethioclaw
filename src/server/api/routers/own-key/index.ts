import { router } from "~/server/api/trpc";
import { check } from "./check";
import { get } from "./get";
import { remove } from "./remove";
import { save } from "./save";

export const ownKeyRouter = router({ get, save, check, remove });
