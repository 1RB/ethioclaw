import {
  showTrpcErrorToast,
  showUndoToast,
} from "~/components/core/toast-notifications";
import { useRemovedIds } from "./use-removed-ids";

interface RemoveOptions<T> {
  id: string;
  message: string;
  /** Runs once undoing is over. Use `lastingClient`, as the page may be closing. */
  commit: () => Promise<T>;
  onCommitted: () => void;
}

/** Hides something at once, and removes it when the chance to undo has passed. */
export function removeWithUndo<T>({
  id,
  message,
  commit,
  onCommitted,
}: RemoveOptions<T>) {
  const { hide, show } = useRemovedIds.getState();

  const handleExpire = async () => {
    try {
      await commit();
      onCommitted();
    } catch (error) {
      show(id);
      showTrpcErrorToast(error);
    }
  };

  hide(id);
  showUndoToast({
    message,
    onUndo: () => show(id),
    onExpire: () => void handleExpire(),
  });
}
