const FADE_MS = 150;

/** On its own: inside of anything that fades, a backdrop has nothing to blur. */
function leaveVeilBehind(veil: HTMLElement): void {
  const { opacity } = getComputedStyle(veil);
  const copy = veil.cloneNode() as HTMLElement;
  copy.inert = true;
  copy.setAttribute("aria-hidden", "true");
  copy.style.pointerEvents = "none";
  document.body.append(copy);
  copy.animate(
    { opacity: [opacity, "0"] },
    { duration: FADE_MS, fill: "forwards" },
  );
  setTimeout(() => copy.remove(), FADE_MS);
}

/**
 * Fades out copies of something that is being removed. The real thing is gone at
 * once, so it holds neither focus nor presses while it fades, and can come back
 * at any moment.
 */
export function leaveBehind(
  elements: HTMLElement[],
  veil: HTMLElement | null = null,
): void {
  if (veil) leaveVeilBehind(veil);
  const box = document.createElement("div");
  box.inert = true;
  box.setAttribute("aria-hidden", "true");
  Object.assign(box.style, {
    position: "fixed",
    inset: "0",
    zIndex: "50",
    pointerEvents: "none",
    transition: `opacity ${FADE_MS}ms var(--ease-out)`,
  });

  for (const element of elements) {
    const copy = element.cloneNode(true) as HTMLElement;
    const moving = element.querySelectorAll<HTMLElement>("[data-part]");
    copy.querySelectorAll<HTMLElement>("[data-part]").forEach((part, i) => {
      const from = moving[i];
      if (!from) return;
      // Where it is right now, also halfway through opening.
      const { translate, scale, opacity } = getComputedStyle(from);
      Object.assign(part.style, { translate, scale, opacity });
    });
    copy.style.opacity = getComputedStyle(element).opacity;
    box.append(copy);
  }

  document.body.append(box);
  // Only what is in the page can be scrolled
  const parts = elements.flatMap((element) => [
    ...element.querySelectorAll("[data-part]"),
  ]);
  box.querySelectorAll("[data-part]").forEach((part, i) => {
    part.scrollTop = parts[i]?.scrollTop ?? 0;
  });
  box.getBoundingClientRect();
  box.style.opacity = "0";
  box.querySelectorAll<HTMLElement>('[data-part="lifted"]').forEach((part) => {
    part.style.transitionDuration = `${FADE_MS}ms`;
    part.style.translate = "0 var(--travel)";
  });
  setTimeout(() => box.remove(), FADE_MS);
}
