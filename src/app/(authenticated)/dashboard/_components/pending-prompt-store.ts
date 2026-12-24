import { create } from "zustand";

export interface PendingPrompt {
  id: number;
  prompt: string;
  /** The to-do this came from. It stays open until the prompt is sent. */
  suggestionId?: string;
  /** On its way, but the server has not confirmed it yet. */
  isSending?: boolean;
}

interface PendingPromptState {
  prompts: PendingPrompt[];
  add: (prompt: Omit<PendingPrompt, "id">) => void;
  markSending: (id: number) => void;
  remove: (id: number) => void;
}

let nextId = 0;

/**
 * Prompts from other screens that wait for chat to be free, oldest first. Kept
 * in memory rather than the URL so a link can never make someone's assistant
 * run a prompt.
 */
export const usePendingPromptStore = create<PendingPromptState>((set) => ({
  prompts: [],
  add: (prompt) =>
    set(({ prompts }) =>
      prompt.suggestionId !== undefined &&
      prompts.some((p) => p.suggestionId === prompt.suggestionId)
        ? { prompts }
        : { prompts: [...prompts, { ...prompt, id: nextId++ }] },
    ),
  markSending: (id) =>
    set(({ prompts }) => ({
      prompts: prompts.map((p) => (p.id === id ? { ...p, isSending: true } : p)),
    })),
  remove: (id) =>
    set(({ prompts }) => ({ prompts: prompts.filter((p) => p.id !== id) })),
}));
