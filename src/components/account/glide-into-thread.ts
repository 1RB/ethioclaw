/**
 * Has the real thread start where the copy of it stands and come down from
 * there, the way messages follow a keyboard that goes away. False if their
 * message isn't in the thread, or for people who want no motion.
 */
export function glideIntoThread(arriving: HTMLElement): boolean {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return false;
  }
  const copy = arriving.querySelector<HTMLElement>("[data-arriving-id]");
  const id = copy?.dataset.arrivingId;
  if (!copy || !id) return false;
  const row = document.querySelector(`[data-row="${CSS.escape(id)}"]`);
  const bubble = row?.querySelector("[data-bubble]");
  const rows = row?.parentElement;
  if (!bubble || !rows) return false;

  const distance =
    copy.getBoundingClientRect().bottom - bubble.getBoundingClientRect().bottom;
  // Added to the thread's own glides, which can start meanwhile
  rows.animate(
    { transform: [`translateY(${distance}px)`, "translateY(0)"] },
    {
      duration: 360,
      easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      composite: "add",
    },
  );
  return true;
}
