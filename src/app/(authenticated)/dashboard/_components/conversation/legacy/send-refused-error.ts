/** The server won't run this message. Its text is written for the user. */
export class SendRefusedError extends Error {
  override name = "SendRefusedError";
}
