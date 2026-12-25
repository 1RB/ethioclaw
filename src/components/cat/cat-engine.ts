import type { Moves } from "./cat-moves";
import {
  CHANNELS,
  PARTS,
  type Channel,
  type Frame,
  type PartName,
  type Pose,
} from "./cat-pose";
import { catPx } from "./cat-size";
import { springAt, type Spring } from "./spring";

export interface Move {
  to: number;
  stiffness: number;
  damping?: number;
  /** In ms. */
  after?: number;
  /** Speed on top of what it has at that moment. */
  kick?: number;
}

interface MovingPart {
  name: PartName;
  element: HTMLElement;
  animation: Animation | null;
}

const FRAME = 1 / 60;
/** The clock starts at 0, so what rests has long been over. */
const BEFORE_ALL = -10;
/** No movement here comes close to it. */
const LONGEST = 1.2;
/** Closer to its goal than this, nobody sees a value move. */
const UNSEEN: Record<Channel, number> = {
  x: 0.4,
  stretch: 0.4,
  duck: 0.4,
  lift: 0.8,
  swing: 0.4,
  claw: 0.03,
  tail: 0.4,
  tailTip: 0.6,
  lid: 0.015,
  joy: 0.02,
  lookX: 0.04,
  lookY: 0.04,
  earLeft: 0.4,
  earRight: 0.4,
  ears: 0.015,
};

const isPartName = (name: string | undefined): name is PartName =>
  name !== undefined && name in PARTS;

/**
 * Moves the parts of the cat. Each channel of the pose is a spring. A change is
 * worked out once, ahead of time, and handed to the browser as keyframes, so
 * nothing runs here while it moves or rests. A new change starts from where the
 * springs are, with the speed they have.
 */
export class CatEngine {
  private readonly parts: MovingPart[];
  private springs: Record<Channel, Spring[]>;
  private barWidth = 1;
  private scale = 1;
  /** One of the animations, all start together. It is the clock. */
  private lead: Animation | null = null;
  private time = 0;
  private startedAt = 0;
  private duration = 0;

  constructor(root: HTMLElement, pose: Pose) {
    this.parts = [];
    for (const element of root.querySelectorAll<HTMLElement>("[data-part]")) {
      const name = element.dataset.part;
      if (isPartName(name)) this.parts.push({ name, element, animation: null });
    }
    this.springs = this.rest(pose);
  }

  /** `scale` is how much larger than usual the cat is drawn. */
  setSize(barWidth: number, scale: number): void {
    this.barWidth = barWidth;
    this.scale = scale;
  }

  isMoving(): boolean {
    this.now();
    return this.lead !== null;
  }

  /** Takes the pose at once. Channels left out go to where they were heading. */
  snap(pose: Partial<Pose>): void {
    this.now();
    this.lead = null;
    this.springs = this.rest({ ...this.goals(), ...pose });
    const now = this.poseAt(this.time);
    for (const part of this.parts) {
      part.animation?.cancel();
      part.animation = null;
      Object.assign(part.element.style, this.rested(part, now));
    }
  }

  /** Adds to a value at once, for example when its zero has moved. */
  shift(channel: Channel, by: number): void {
    const { value } = this.at(channel, this.now());
    this.springs[channel] = [
      { ...this.still(value + by), start: this.time, to: this.goal(channel) },
    ];
  }

  /** Sets the moves off and says how long they take, in ms. */
  go(moves: Moves): number {
    const now = this.now();
    for (const channel of CHANNELS) {
      const steps = moves[channel];
      if (!steps) continue;
      for (const step of Array.isArray(steps) ? steps : [steps]) {
        const start = now + (step.after ?? 0) / 1000;
        const { value, speed } = this.at(channel, start);
        this.springs[channel] = [
          ...this.springs[channel].filter((spring) => spring.start <= start),
          {
            start,
            from: value,
            speed: speed + (step.kick ?? 0),
            to: step.to,
            stiffness: step.stiffness,
            damping: step.damping ?? 1,
          },
        ];
      }
    }
    return this.bake(now) * 1000;
  }

  stop(): void {
    for (const part of this.parts) {
      part.animation?.cancel();
      part.animation = null;
    }
    this.lead = null;
  }

  private bake(now: number): number {
    const moving = new Set<Channel>();
    let duration = 0;
    for (const channel of CHANNELS) {
      const end = this.settle(channel, now);
      if (end <= now) continue;
      moving.add(channel);
      duration = Math.max(duration, end - now);
    }
    if (duration === 0) return 0;

    const count = Math.max(2, Math.ceil(duration / FRAME));
    const poses = Array.from({ length: count }, (_, i) =>
      this.poseAt(now + (duration * i) / count),
    );
    poses.push(this.goals());

    this.lead = null;
    this.startedAt = now;
    this.duration = duration;
    for (const part of this.parts) {
      const isMoving = PARTS[part.name].channels.some((c) => moving.has(c));
      if (!isMoving && !part.animation) continue;
      this.play(part, poses);
    }
    return duration;
  }

  private play(part: MovingPart, poses: Pose[]): void {
    const frames = poses.map((pose) => this.frame(part, pose));
    const last = frames[frames.length - 1];
    const previous = part.animation;
    part.animation = null;
    const key = JSON.stringify(last);
    if (last && frames.some((frame) => JSON.stringify(frame) !== key)) {
      const animation = part.element.animate(frames, {
        duration: this.duration * 1000,
      });
      animation.onfinish = () => {
        if (part.animation === animation) part.animation = null;
      };
      part.animation = animation;
      this.lead = animation;
    }
    // Where it stays once the animation is over
    Object.assign(part.element.style, this.rested(part, this.goals()));
    previous?.cancel();
  }

  /** Drops the springs that are over, and says when the channel comes to rest. */
  private settle(channel: Channel, now: number): number {
    const all = this.springs[channel];
    const current = all.filter((spring) => spring.start <= now).pop();
    const left = all.filter((s) => s === current || s.start > now);
    this.springs[channel] = left;
    const last = left[left.length - 1];
    if (!last) return now;

    let end = left.length > 1 ? last.start : now;
    const unseen = UNSEEN[channel];
    for (let t = Math.max(now, last.start); t < now + LONGEST; t += FRAME / 2) {
      const { value, speed } = springAt(last, t);
      const isAway = Math.abs(value - last.to) > unseen;
      if (isAway || Math.abs(speed) > unseen * 14) end = t + FRAME / 2;
    }
    return end;
  }

  private now(): number {
    if (!this.lead) return this.time;
    const { playState, currentTime } = this.lead;
    if (playState === "finished" || playState === "idle") {
      this.lead = null;
      this.time = this.startedAt + this.duration;
    } else {
      this.time = this.startedAt + Number(currentTime ?? 0) / 1000;
    }
    return this.time;
  }

  /** Worked out here, so that the browser has less to do for each keyframe. */
  private frame(part: MovingPart, pose: Pose): Frame {
    return PARTS[part.name].toFrame(
      pose,
      this.barWidth,
      (px) => `${px * this.scale}px`,
    );
  }

  /** The same, for good: it follows the size of the text. */
  private rested(part: MovingPart, pose: Pose): Frame {
    return PARTS[part.name].toFrame(pose, this.barWidth, catPx);
  }

  private at(channel: Channel, time: number): { value: number; speed: number } {
    const all = this.springs[channel];
    const spring = all.filter((s) => s.start <= time).pop() ?? all[0];
    return spring ? springAt(spring, time) : { value: 0, speed: 0 };
  }

  private goal(channel: Channel): number {
    return this.springs[channel].at(-1)?.to ?? 0;
  }

  private goals(): Pose {
    return this.toPose((channel) => this.goal(channel));
  }

  private poseAt(time: number): Pose {
    return this.toPose((channel) => this.at(channel, time).value);
  }

  private toPose(read: (channel: Channel) => number): Pose {
    const entries = CHANNELS.map((channel) => [channel, read(channel)]);
    return Object.fromEntries(entries) as Pose;
  }

  private rest(pose: Pose): Record<Channel, Spring[]> {
    const entries = CHANNELS.map((c) => [c, [this.still(pose[c])]]);
    return Object.fromEntries(entries) as Record<Channel, Spring[]>;
  }

  private still(value: number): Spring {
    return {
      start: BEFORE_ALL,
      from: value,
      speed: 0,
      to: value,
      stiffness: 20,
      damping: 1,
    };
  }
}
