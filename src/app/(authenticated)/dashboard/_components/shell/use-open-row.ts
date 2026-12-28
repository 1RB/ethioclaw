import { create } from "zustand";

interface OpenRow {
  /** One at a time in both doors, so a door never turns into a wall of forms. */
  openId: string | null;
  /** Comes into view once it is there. */
  soughtId: string | null;
  toggle: (id: string) => void;
  /** From elsewhere, such as a note at the side or an address. */
  show: (id: string) => void;
}

/** Which row of the doors is open. */
export const useOpenRow = create<OpenRow>((set) => ({
  openId: null,
  soughtId: null,
  toggle: (id) =>
    set(({ openId }) => ({
      openId: openId === id ? null : id,
      soughtId: null,
    })),
  show: (id) => set({ openId: id, soughtId: id }),
}));
