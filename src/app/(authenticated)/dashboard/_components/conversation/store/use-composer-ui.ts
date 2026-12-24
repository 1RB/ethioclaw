import { create } from "zustand";
import type { ComposerUi } from "../contract";

/** Change it with `useComposerUi.setState`. */
export const useComposerUi = create<ComposerUi>(() => ({
  mode: { type: "new" },
  menu: null,
  sheet: null,
  feedbackFor: null,
  isPastingEmail: false,
  isSearchOpen: false,
  isVoiceOpen: false,
}));
