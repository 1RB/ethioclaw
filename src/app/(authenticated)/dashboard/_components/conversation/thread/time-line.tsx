import { useClock } from "../../today/use-clock";
import { formatClock, formatDay } from "./format-moment";

interface TimeLineProps {
  date: Date;
  startsDay: boolean;
}

/** The centred day or time between messages. */
export function TimeLine({ date, startsDay }: TimeLineProps) {
  const now = useClock(Date.now());

  return (
    <p className="text-muted-foreground text-label pt-6 pb-2 text-center">
      <time dateTime={date.toISOString()}>
        {startsDay && (
          <span className="font-semibold">{formatDay(date, now)} </span>
        )}
        <span className="font-normal">{formatClock(date)}</span>
      </time>
    </p>
  );
}
