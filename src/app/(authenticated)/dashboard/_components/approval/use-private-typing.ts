import { create } from "zustand";

/** The card with the field the user is in, if the assistant never sees that field. */
export const usePrivateTyping = create<{ typingIn: string | null }>(() => ({
  typingIn: null,
}));

/** Leaves alone what the user has moved on to since. */
export function endPrivateTyping(id: string): void {
  if (usePrivateTyping.getState().typingIn === id) {
    usePrivateTyping.setState({ typingIn: null });
  }
}
