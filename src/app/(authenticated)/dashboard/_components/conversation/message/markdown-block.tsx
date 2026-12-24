import { memo } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { MARKDOWN_COMPONENTS } from "./markdown-components";

const PLUGINS = [remarkGfm];
/** Anything that could mean more than itself in Markdown, addresses included. */
const MARKUP = /[*_`~[\]<>#|\\&@]|:\/\/|www\.|^[ \t]|^(?:[-+=]|\d+[.)])|\n/im;

/** One piece of a text. It only renders again when its own words change. */
export const MarkdownBlock = memo(function MarkdownBlock({
  text,
}: {
  text: string;
}) {
  return (
    <div className="[&>:first-child]:mt-0 [&>:last-child]:mb-0">
      {MARKUP.test(text) ? (
        <Markdown remarkPlugins={PLUGINS} components={MARKDOWN_COMPONENTS}>
          {text}
        </Markdown>
      ) : (
        // Most of what is said, and far cheaper while it streams in
        <p>{text}</p>
      )}
    </div>
  );
});
