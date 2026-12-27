import { FileError } from "../file-error";

/** Of work. The largest files that people have take about half of it. */
const MAX_WORK_MS = 5_000;
/** On the clock, which goes on while a busy server does something else. */
const MAX_MS = 20_000;
/** Asking for the time at each step would take longer than the steps. */
const WORK_PER_LOOK = 100_000;
/** What a step costs beside its characters. */
const STEP = 100;

/**
 * How long one file may be read. A small one can hold a lot of work, and nothing
 * else runs in this process in the meantime.
 */
export class ReadingTime {
  private readonly endsAt = Date.now() + MAX_MS;
  private readonly started = process.cpuUsage();
  private sinceLook = 0;

  /** For a step that may be long, such as unpacking something. */
  look(): void {
    this.sinceLook = 0;
    const { user, system } = process.cpuUsage(this.started);
    const isOver = (user + system) / 1_000 > MAX_WORK_MS;
    if (isOver || Date.now() > this.endsAt) {
      throw new FileError("It takes too long to read.");
    }
  }

  spend(chars = 0): void {
    this.sinceLook += STEP + chars;
    if (this.sinceLook > WORK_PER_LOOK) this.look();
  }
}
