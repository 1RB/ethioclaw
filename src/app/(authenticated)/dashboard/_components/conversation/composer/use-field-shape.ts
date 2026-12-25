import { useCallback, useEffect, useLayoutEffect, type RefObject } from "react";

/**
 * With a second line, the words need the room more than the buttons. They get it
 * right as they run out of it, so none of them jumps back up a line later.
 */
const LINE_SHAPE_LINES = 1;

interface FieldShape {
  /** The glass around everything. It gets `data-long` and `--above`. */
  boxRef: RefObject<HTMLElement | null>;
  /** The words and the buttons, below a reply or photos. */
  rowRef: RefObject<HTMLElement | null>;
  fieldRef: RefObject<HTMLTextAreaElement | null>;
  text: string;
  /** Changes whenever something else is written in the same field. */
  subject: string;
  /** What lies above the words. Only that it changes matters. */
  above: string;
  /** Keeps the newest words in sight, which nobody types. */
  followsEnd: boolean;
}

/** Where they write must stay in sight, also when the field gets lower. */
function followCaret(field: HTMLTextAreaElement): void {
  const isAtEnd = field.selectionEnd === field.value.length;
  if (isAtEnd && document.activeElement === field) {
    field.scrollTop = field.scrollHeight;
  }
}

/**
 * Gives the field the height of its text, and the shape for it: a line beside
 * the buttons, or a page above them. A page stays one until the field is empty,
 * so that deleting a word never moves anything. It writes to the elements
 * directly, right after layout, so typing isn't followed by a second drawing.
 */
export function useFieldShape({
  boxRef,
  rowRef,
  fieldRef,
  text,
  subject,
  above,
  followsEnd,
}: FieldShape): void {
  const fit = useCallback(() => {
    const [box, row, field] = [
      boxRef.current,
      rowRef.current,
      fieldRef.current,
    ];
    if (!box || !row || !field) return;
    const { scrollTop } = field;
    box.style.setProperty("--above", `${row.offsetTop}px`);
    field.style.height = "auto";
    if (!field.value) box.removeAttribute("data-long");
    else if (!box.hasAttribute("data-long")) {
      const { lineHeight, paddingTop, paddingBottom } = getComputedStyle(field);
      const room =
        LINE_SHAPE_LINES * parseFloat(lineHeight) +
        parseFloat(paddingTop) +
        parseFloat(paddingBottom);
      if (field.scrollHeight > room + 1) box.setAttribute("data-long", "");
    }
    field.style.height = `${field.scrollHeight}px`;
    field.scrollTop = scrollTop;
    followCaret(field);
  }, [boxRef, rowRef, fieldRef]);

  useLayoutEffect(() => {
    boxRef.current?.removeAttribute("data-long");
  }, [boxRef, subject]);

  useLayoutEffect(fit, [fit, text, subject, above]);

  useLayoutEffect(() => {
    const field = fieldRef.current;
    if (followsEnd && field) field.scrollTop = field.scrollHeight;
  }, [fieldRef, followsEnd, text]);

  // Another width, such as after turning the phone, breaks the lines elsewhere
  useEffect(() => {
    const [box, field] = [boxRef.current, fieldRef.current];
    if (!box || !field) return;
    let width = box.clientWidth;
    let height = field.clientHeight;
    const observer = new ResizeObserver(() => {
      if (box.clientWidth !== width) fit();
      // The keyboard opened, and left less room
      else if (field.clientHeight < height) followCaret(field);
      width = box.clientWidth;
      height = field.clientHeight;
    });
    observer.observe(box);
    observer.observe(field);
    return () => observer.disconnect();
  }, [boxRef, fieldRef, fit]);
}
