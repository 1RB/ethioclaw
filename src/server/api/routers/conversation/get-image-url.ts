/** `index` counts the images of the message from 0. */
export function getImageUrl(messageId: string, index: number): string {
  return `/api/chat/image/${encodeURIComponent(messageId)}/${index}`;
}
