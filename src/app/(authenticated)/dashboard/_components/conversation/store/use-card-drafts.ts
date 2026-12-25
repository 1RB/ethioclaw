import { create } from "zustand";
import type { CardDrafts } from "../contract";

export const useCardDrafts = create<CardDrafts>((set) => ({
  drafts: {},
  setDraft: (approvalId, edits) =>
    set(({ drafts }) => ({ drafts: { ...drafts, [approvalId]: edits } })),
  clearDraft: (approvalId) =>
    set(({ drafts: { [approvalId]: _cleared, ...drafts } }) => ({ drafts })),
}));
