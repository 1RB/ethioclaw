import type { CSSProperties } from "react";
import { cn } from "~/lib/utils";
import styles from "./sent-word.module.css";
import skyStyles from "./hero-sky.module.css";

/** When each letter is typed, in seconds, and at the end when it is sent. */
const TYPED_AT = [0.7, 0.83, 0.94, 1.1, 1.5];

/** A word of the headline. It is typed, sent as a message, and gets an answer. */
export function SentWord({ children }: { children: string }) {
  return (
    <span className={cn(styles.sent, "text-sent-foreground")}>
      <span className="sr-only">{children}</span>
      <span aria-hidden className={cn(styles.bubble, "bg-sent")} />
      <span aria-hidden className={styles.word}>
        {[...children].map((letter, index) => {
          const at = TYPED_AT[index] ?? 0;
          return (
            <span
              key={index}
              className={styles.letter}
              style={
                {
                  "--at": `${at}s`,
                  "--until-next": `${(TYPED_AT[index + 1] ?? at) - at}s`,
                } as CSSProperties
              }
            >
              {letter}
            </span>
          );
        })}
      </span>
      <span
        aria-hidden
        className={cn(
          skyStyles.paper,
          styles.reply,
          "absolute top-[calc(100%-0.55rem)] -left-7 text-[1.0625rem] leading-6 font-normal tracking-[-0.01em] md:top-[calc(100%-0.8rem)] md:-left-[1.4rem] md:text-lg",
        )}
      >
        <span className={cn(styles.note, styles.answer)}>On it.</span>
        <span className={cn(styles.note, styles.dots)}>
          <span />
          <span />
          <span />
        </span>
      </span>
    </span>
  );
}
