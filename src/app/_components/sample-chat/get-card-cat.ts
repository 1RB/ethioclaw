import type { CatState } from "~/components/cat/cat-state";
import type { CardItem } from "./chat-state";
import { CARDS } from "./sample-script";

interface CardCat {
  state: CatState;
  sentence: string;
}

/** What the cat on a card does and says, as in the app. */
export function getCardCat(
  { card, status, body }: CardItem,
  isEditing: boolean,
): CardCat {
  switch (status) {
    case "pending": {
      if (isEditing) {
        return { state: "backing-off", sentence: "Fix it. I'll wait." };
      }
      const { asks, body: first } = CARDS[card];
      const isBetter = body !== first;
      return {
        state: "waiting",
        sentence: isBetter ? `Better. ${asks}` : asks,
      };
    }
    case "working":
      return { state: "letting-go", sentence: "On it." };
    default:
      return {
        state: "gone",
        sentence: status === "skipped" ? "Leaving it." : "On it.",
      };
  }
}
