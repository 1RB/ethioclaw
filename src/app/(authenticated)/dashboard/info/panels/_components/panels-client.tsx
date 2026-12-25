"use client";

import moment from "moment";
import { useClock } from "../../../_components/info/use-clock";
import { Panels } from "../../../_components/panel/panels";

export function PanelsClient() {
  return <Panels now={useClock(moment().valueOf())} />;
}
