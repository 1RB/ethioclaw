import { hasReducedMotion } from "../thread/glide";

const SINK_MS = 120;

/**
 * Lets a copy of what is about to go from above the words sink behind the glass.
 * Call it right before. The real one is gone at once, so nothing waits for it.
 */
export function sinkBehind(element: HTMLElement, root: HTMLElement): void {
  const { left, top, width, height } = element.getBoundingClientRect();
  if (height < 4 || hasReducedMotion()) return;
  const frame = root.getBoundingClientRect();
  const copy = element.cloneNode(true) as HTMLElement;
  copy.inert = true;
  copy.setAttribute("aria-hidden", "true");
  copy.querySelectorAll("[id]").forEach((node) => node.removeAttribute("id"));
  Object.assign(copy.style, {
    position: "absolute",
    zIndex: "-1",
    left: `${left - frame.left}px`,
    // From below, which stays where it is while the field gets lower
    bottom: `${frame.bottom - top - height}px`,
    width: `${width}px`,
    height: `${height}px`,
    borderRadius: "var(--radius-field) var(--radius-field) 0 0",
    background: "var(--popover)",
  });
  root.append(copy);
  // A copy starts at its beginning, wherever the photos were scrolled to
  const originals = element.querySelectorAll("*");
  copy.querySelectorAll("*").forEach((node, i) => {
    const scrolled = originals[i]?.scrollLeft;
    if (scrolled) node.scrollLeft = scrolled;
  });
  const end = () => copy.remove();
  copy.animate(
    { transform: ["none", `translateY(${height}px)`], opacity: [1, 0] },
    { duration: SINK_MS, easing: "ease-out", fill: "forwards" },
  );
  setTimeout(end, SINK_MS);
}
