import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  type RefObject,
} from "react";
import { letRoomGlide } from "../store/thread-signals";
import { GLIDE, hasReducedMotion } from "../thread/glide";

/** Drawing that follows a key this soon is because of it. */
const KEY_MS = 100;
const RADIUS = "var(--radius-field)";

interface FieldLift {
  boxRef: RefObject<HTMLElement | null>;
  /** The upper edge of the glass, which goes along with the opening. */
  lidRef: RefObject<HTMLElement | null>;
  /** What lies above the words. Only that it changes matters. */
  above: string;
}

/**
 * Opens the field for what a finger puts above the words, on the same clock as
 * the rows that make room for it. The field has its new size at once and only
 * its edge moves, so the words and the buttons keep still. Returns what to call
 * for every key, since those move nothing.
 */
export function useFieldLift({ boxRef, lidRef, above }: FieldLift) {
  const keyedAtRef = useRef(-Infinity);
  const heightRef = useRef(0);
  const aboveRef = useRef(above);

  useLayoutEffect(() => {
    const [box, lid] = [boxRef.current, lidRef.current];
    if (!box || !lid) return;
    const height = box.offsetHeight;
    const grown = height - heightRef.current;
    heightRef.current = height;
    const hasChanged = aboveRef.current !== above;
    aboveRef.current = above;
    if (!hasChanged || performance.now() - keyedAtRef.current < KEY_MS) return;

    letRoomGlide();
    // Where the edge is right now, if it was still on its way
    const { transform } = getComputedStyle(lid);
    const rest = transform === "none" ? 0 : new DOMMatrix(transform).m42;
    for (const element of [box, lid]) {
      element.getAnimations().forEach((animation) => {
        if (animation.id === "lift") animation.cancel();
      });
    }
    const distance = grown + rest;
    if (distance < 4 || hasReducedMotion()) return;
    box.animate(
      {
        clipPath: [
          `inset(${distance}px 0 0 0 round ${RADIUS})`,
          `inset(0 round ${RADIUS})`,
        ],
      },
      { ...GLIDE, id: "lift" },
    );
    lid.animate(
      {
        transform: [`translateY(${distance}px)`, "translateY(0)"],
        opacity: [1, 1],
      },
      { ...GLIDE, id: "lift" },
    );
  });

  // The keyboard, or turning the phone, changes the height without a drawing
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const observer = new ResizeObserver(() => {
      heightRef.current = box.offsetHeight;
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, [boxRef]);

  return useCallback(() => {
    keyedAtRef.current = performance.now();
  }, []);
}
