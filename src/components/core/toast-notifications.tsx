import { toast } from "sonner";
import { parseTrpcError } from "~/clients/trpc/errors";
import { ActionToast } from "./action-toast";
import { UndoToast } from "./undo-toast";

export function showSuccessToast(message: string) {
  toast.success(message);
}

export function showErrorToast(message: string) {
  toast.error(message);
}

export function showLoadingToast(message: string) {
  return toast.loading(message);
}

/** `isAtTop` is for a message about something at the end of the thread. */
export function showInfoToast(message: string, { isAtTop = false } = {}) {
  toast.info(message, isAtTop ? { position: "top-center" } : undefined);
}

export function dismissToast(toastId: string | number) {
  toast.dismiss(toastId);
}

export function showTrpcErrorToast(error: unknown) {
  const { title, description } = parseTrpcError(error);
  toast.error(title, { description });
}

export function trpcToastOnError(error: unknown) {
  showTrpcErrorToast(error);
}

interface ActionToastOptions {
  message: string;
  action: string;
  onAction: () => void;
}

/** Stays until it is dismissed. For something that failed and can be done again. */
export function showActionToast({
  message,
  action,
  onAction,
}: ActionToastOptions) {
  toast.custom(
    (id) => (
      <ActionToast
        message={message}
        action={action}
        onAction={() => {
          toast.dismiss(id);
          onAction();
        }}
        onDismiss={() => toast.dismiss(id)}
      />
    ),
    { duration: Infinity },
  );
}

interface UndoToastOptions {
  message: string;
  onUndo: () => void;
  /**
   * Called once when undoing is no longer possible: the time ran out, the toast
   * was swiped away, or the page was hidden. For work that waits until then.
   */
  onExpire?: () => void;
  duration?: number;
  /** For something at the end of the thread, which it would cover. */
  isAtTop?: boolean;
}

export function showUndoToast({
  message,
  onUndo,
  onExpire,
  duration = 5_000,
  isAtTop = false,
}: UndoToastOptions) {
  let isSettled = false;
  const settle = (id: string | number, callback?: () => void) => {
    if (isSettled) return;
    isSettled = true;
    toast.dismiss(id);
    callback?.();
  };

  toast.custom(
    (id) => (
      <UndoToast
        message={message}
        duration={duration}
        onUndo={() => settle(id, onUndo)}
        onExpire={() => settle(id, onExpire)}
      />
    ),
    {
      duration: Infinity,
      onDismiss: ({ id }) => settle(id, onExpire),
      ...(isAtTop && { position: "top-center" }),
    },
  );
}
