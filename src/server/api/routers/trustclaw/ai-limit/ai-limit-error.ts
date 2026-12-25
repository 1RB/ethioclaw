/** Thrown instead of starting a model call once the day's limit is reached. */
export class AiLimitError extends Error {
  constructor() {
    super("Today's limit is reached");
    this.name = "AiLimitError";
  }
}
