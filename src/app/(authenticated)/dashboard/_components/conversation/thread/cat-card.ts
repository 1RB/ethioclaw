import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";
import { conversationStore } from "../store/conversation-store";
import { listCardIds, onRowsChange } from "./thread-rows";

/** The card the cat sits on: the newest that waits. Never more than one. */
const catCard = createStore<{ id: string | null }>(() => ({ id: null }));

/**
 * Whether a card shows its buttons right now. It goes before what the thread
 * knows, so that the cat moves in the same frame as the card changes.
 */
const waitingOnScreen = new Map<string, boolean>();

function update(): void {
  const { cards } = conversationStore.getState();
  const isWaiting = (id: string) =>
    waitingOnScreen.get(id) ??
    // One that isn't known yet has only just been made
    (cards[id]?.status ?? "pending") === "pending";
  catCard.setState({ id: listCardIds().reverse().find(isWaiting) ?? null });
}

update();
onRowsChange(update);

export function noteCardOnScreen(id: string, isWaiting: boolean): void {
  if (waitingOnScreen.get(id) === isWaiting) return;
  waitingOnScreen.set(id, isWaiting);
  update();
}

export function useHasCat(approvalId: string): boolean {
  return useStore(catCard, ({ id }) => id === approvalId);
}
