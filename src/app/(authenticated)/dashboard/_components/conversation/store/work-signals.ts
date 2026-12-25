import { createStore } from "zustand/vanilla";

interface WorkSignals {
  /** A request was approved, and the reply that follows hasn't begun yet. */
  isGoingOn: boolean;
  /** The bubble below the messages is in sight and says what is being done. */
  isLabelInSight: boolean;
}

/** About the work under way, for parts of the page that don't know each other. */
export const workSignals = createStore<WorkSignals>(() => ({
  isGoingOn: false,
  isLabelInSight: false,
}));

export function setGoingOn(isGoingOn: boolean): void {
  if (workSignals.getState().isGoingOn !== isGoingOn) {
    workSignals.setState({ isGoingOn });
  }
}
