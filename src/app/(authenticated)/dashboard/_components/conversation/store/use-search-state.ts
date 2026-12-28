import { create } from "zustand";

interface SearchState {
  typed: string;
  /** Which match the thread shows, by its place in the list. */
  picked: number | null;
}

export const NO_SEARCH: SearchState = { typed: "", picked: null };

/** Outside of the two views, so turning a tablet keeps what was found. */
export const useSearchState = create<SearchState>(() => NO_SEARCH);
