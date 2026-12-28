import type { BubbleTarget } from "../contract";

/** What `MessageGestures` puts on its element, so that a target can be found again. */
export interface BubbleAttributes {
  "data-bubble": "";
  "data-message-id": string;
  "data-bubble-key": string;
  "data-approval-id": string | undefined;
  "data-file-id": string | undefined;
}

export function getBubbleAttributes({
  messageId,
  bubbleKey,
  approvalId,
  fileId,
}: BubbleTarget): BubbleAttributes {
  return {
    "data-bubble": "",
    "data-message-id": messageId,
    "data-bubble-key": bubbleKey,
    "data-approval-id": approvalId,
    "data-file-id": fileId,
  };
}

/** In the order shown. */
function findBubbles(messageId: string): HTMLElement[] {
  return [
    ...document.querySelectorAll<HTMLElement>(
      `[data-bubble][data-message-id="${CSS.escape(messageId)}"]`,
    ),
  ];
}

/** The bubble on screen, or null while its row isn't rendered. */
export function findBubble({
  messageId,
  bubbleKey,
  approvalId,
  fileId,
}: BubbleTarget): HTMLElement | null {
  const bubbles = findBubbles(messageId);
  return (
    bubbles.find(
      ({ dataset }) =>
        dataset.bubbleKey === bubbleKey &&
        dataset.approvalId === approvalId &&
        dataset.fileId === fileId,
    ) ??
    bubbles.at(-1) ??
    null
  );
}

/** What a control for a whole message acts on: the last bubble or card it shows. */
export function getLastTarget(messageId: string): BubbleTarget {
  const last = findBubbles(messageId).at(-1)?.dataset;
  return {
    messageId,
    bubbleKey: last?.bubbleKey ?? "",
    approvalId: last?.approvalId,
    fileId: last?.fileId,
  };
}

/** Its place without the slight shrinking while it is pressed. */
export function getRestingRect(bubble: HTMLElement): DOMRect {
  const { left, right, top, bottom } = bubble.getBoundingClientRect();
  // Not offsetWidth: rounded down, a copy of the text would wrap differently.
  const style = getComputedStyle(bubble);
  const width = parseFloat(style.width);
  const height = parseFloat(style.height);
  return new DOMRect(
    (left + right - width) / 2,
    (top + bottom - height) / 2,
    width,
    height,
  );
}
