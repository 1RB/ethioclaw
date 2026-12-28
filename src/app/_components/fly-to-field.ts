const FLIGHT_MS = 560;
/** The last part of the flight, in which the copy gives way to the field. */
const FADE_MS = 200;

/** Where the words of an example stand inside of it. */
function getWordsRect(pill: HTMLElement) {
  const range = document.createRange();
  range.selectNodeContents(pill.lastChild ?? pill);
  return range.getBoundingClientRect();
}

/**
 * Takes a copy of an example from its cloud into the message field. Its words
 * land right where the field shows them. It is done as soon as they are about
 * to stand still, so that the field can take them over while the copy fades.
 */
export async function flyToField(
  pill: HTMLElement,
  field: HTMLElement,
): Promise<void> {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const from = pill.getBoundingClientRect();
  const words = getWordsRect(pill);
  const to = field.getBoundingClientRect();
  const fieldStyle = getComputedStyle(field);
  const size = from.width / pill.offsetWidth;
  const endSize =
    parseFloat(fieldStyle.fontSize) /
    parseFloat(getComputedStyle(pill).fontSize);
  const wordsX = (words.left - from.left) / size;
  const wordsY = (words.top + words.height / 2 - from.top) / size;
  const x = to.left + parseFloat(fieldStyle.paddingLeft) - wordsX * endSize;
  const y = to.top + to.height / 2 - wordsY * endSize;

  const copy = pill.cloneNode(true) as HTMLElement;
  copy.setAttribute("aria-hidden", "true");
  copy.tabIndex = -1;
  Object.assign(copy.style, {
    position: "fixed",
    left: "0",
    top: "0",
    margin: "0",
    zIndex: "40",
    transformOrigin: "0 0",
    transition: "none",
    pointerEvents: "none",
  });
  document.body.append(copy);

  const start = `translate(${from.left}px, ${from.top}px) scale(${size})`;
  const end = `translate(${x}px, ${y}px) scale(${endSize})`;
  const flight = {
    duration: FLIGHT_MS,
    easing: "cubic-bezier(0.3, 0.1, 0.1, 1)",
    fill: "forwards",
  } as const;
  copy.animate([{ transform: start }, { transform: end }], flight);
  // Only the words arrive: the icon and what would stand out of the field go
  copy.animate(
    [
      { clipPath: "inset(-2.5rem round 1.4rem)" },
      { clipPath: `inset(0.5rem 0 0.75rem ${wordsX - 12}px round 1rem)` },
    ],
    flight,
  );
  copy.firstElementChild?.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: FLIGHT_MS / 2,
    fill: "forwards",
  });
  const fade = copy.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: FADE_MS,
    delay: FLIGHT_MS - FADE_MS / 2,
    fill: "forwards",
  });
  fade.finished.finally(() => copy.remove()).catch(() => undefined);
  // On the clock of the flight, so that both stay together on a slow phone
  await copy
    .animate([], { duration: FLIGHT_MS - FADE_MS / 2 })
    .finished.catch(() => undefined);
}
