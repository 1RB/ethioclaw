import { create } from "zustand";

interface RemovedIds {
  ids: ReadonlySet<string>;
  hide: (id: string) => void;
  show: (id: string) => void;
}

/**
 * What was removed while it can still be undone. Lists leave these out, so a
 * refetch in the meantime can't bring one back.
 */
export const useRemovedIds = create<RemovedIds>((set) => ({
  ids: new Set(),
  hide: (id) => set(({ ids }) => ({ ids: new Set(ids).add(id) })),
  show: (id) =>
    set(({ ids }) => ({ ids: new Set([...ids].filter((i) => i !== id)) })),
}));
