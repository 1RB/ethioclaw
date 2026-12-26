import { BriefSchedule } from "../../automations/_components/brief-schedule";
import { Row } from "../shell/row";
import { BRIEF_ROW_ID } from "./get-task-row-id";
import { TaskTitle } from "./task-title";

/** The brief is a task like the others, only that it can be there before it is on. */
export function BriefOffer() {
  return (
    <Row
      id={BRIEF_ROW_ID}
      title={<TaskTitle time="Off" name="Morning brief" isOff />}
    >
      <BriefSchedule />
    </Row>
  );
}
