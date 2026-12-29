import { create } from "zustand";

interface TelegramLink {
  /** Null until one was made. */
  token: string | null;
  botUsername: string | null;
  now: number;
  expiresAt: number;
}

const NONE: TelegramLink = {
  token: null,
  botUsername: null,
  now: 0,
  expiresAt: 0,
};

interface TelegramLinkStore extends TelegramLink {
  setLink: (link: TelegramLink) => void;
  tick: (now: number) => void;
  reset: () => void;
}

/** The link that waits to be used in Telegram. It outlives the page that made it. */
export const useTelegramLinkStore = create<TelegramLinkStore>((set) => ({
  ...NONE,
  setLink: (link) => set(link),
  tick: (now) => set({ now }),
  reset: () => set(NONE),
}));
