/**
 * Has Back close the panel in browsers that don't do it for a dialog, which are
 * those without CloseWatcher. A step in the history stands for the open panel.
 */
export class PanelBack {
  private isAdded = false;

  constructor(private readonly onBack: () => void) {}

  private readonly handleBack = (): void => {
    this.forget();
    this.onBack();
  };

  private forget(): void {
    this.isAdded = false;
    window.removeEventListener("popstate", this.handleBack);
  }

  add(): void {
    if ("CloseWatcher" in window || this.isAdded) return;
    this.isAdded = true;
    // The router's own state is kept, so it finds nothing to do
    window.history.pushState(window.history.state, "");
    window.addEventListener("popstate", this.handleBack);
  }

  /** Takes the step out again. Resolves when the page before it is current. */
  remove(): Promise<void> {
    if (!this.isAdded) return Promise.resolve();
    this.forget();
    return new Promise((resolve) => {
      window.addEventListener("popstate", () => resolve(), { once: true });
      window.history.back();
    });
  }
}
