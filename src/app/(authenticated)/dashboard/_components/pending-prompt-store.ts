import { create } from "zustand";

interface PendingPromptState {
  prompt: string | null;
  setPrompt: (prompt: string) => void;
  takePrompt: () => string | null;
}

/**
 * Carries a prompt from another screen into chat. Kept in memory rather than
 * the URL so a link can never make someone's assistant run a prompt.
 */
export const usePendingPromptStore = create<PendingPromptState>((set, get) => ({
  prompt: null,
  setPrompt: (prompt) => set({ prompt }),
  takePrompt: () => {
    const { prompt } = get();
    if (prompt !== null) set({ prompt: null });
    return prompt;
  },
}));
