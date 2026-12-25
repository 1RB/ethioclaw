import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";
import type { ConversationState } from "../contract";
import { conversationStore } from "../store/conversation-store";
import { buildRows, type Row } from "./build-rows";

interface ThreadRows {
  /** The same array until a row comes or goes. */
  ids: string[];
  byId: Map<string, Row>;
}

const rowsStore = createStore<ThreadRows>(() => ({ ids: [], byId: new Map() }));

function update({ messages, cards }: ConversationState): void {
  const { ids: known, byId } = rowsStore.getState();
  const rows = buildRows(messages, cards, byId);
  const isSame =
    rows.length === known.length &&
    rows.every(({ message }, i) => message.id === known[i]);
  rowsStore.setState({
    ids: isSame ? known : rows.map(({ message }) => message.id),
    byId: new Map(rows.map((row) => [row.message.id, row])),
  });
}

update(conversationStore.getState());
conversationStore.subscribe((state, previous) => {
  if (state.messages !== previous.messages || state.cards !== previous.cards) {
    update(state);
  }
});

export function getRow(id: string | undefined): Row | undefined {
  return id === undefined ? undefined : rowsStore.getState().byId.get(id);
}

/** Every request the thread shows, from the top down. */
export function listCardIds(): string[] {
  const { ids, byId } = rowsStore.getState();
  return ids.flatMap((id) =>
    (byId.get(id)?.blocks ?? []).flatMap((block) =>
      block.type === "card" ? [block.approvalId] : [],
    ),
  );
}

/** Also called when only what is in a row changed. */
export function onRowsChange(listener: () => void): () => void {
  return rowsStore.subscribe(listener);
}

/** Changes only when a row comes or goes, not while one of them grows. */
export function useRowIds(): string[] {
  return useStore(rowsStore, ({ ids }) => ids);
}

/**
 * Each row listens for itself, so that streaming renders one of them and not the
 * whole thread.
 */
export function useRow(id: string): Row | undefined {
  return useStore(rowsStore, ({ byId }) => byId.get(id));
}
