import type { Components } from "react-markdown";
import { isHttpUrl } from "../../../panel/is-http-url";

const LINK =
  "focus-visible:ring-ring decoration-muted-foreground/60 hover:decoration-foreground rounded-sm underline underline-offset-4 transition-colors outline-none [overflow-wrap:anywhere] focus-visible:ring-2";

export const MARKDOWN_COMPONENTS: Components = {
  h1: ({ children }) => <h2 className="mt-6 mb-2 text-xl">{children}</h2>,
  h2: ({ children }) => <h2 className="mt-6 mb-2 text-lg">{children}</h2>,
  h3: ({ children }) => <h3 className="mt-5 mb-2 text-base">{children}</h3>,
  h4: ({ children }) => <h4 className="mt-4 mb-1 text-base">{children}</h4>,
  h5: ({ children }) => <h5 className="mt-4 mb-1 text-base">{children}</h5>,
  h6: ({ children }) => <h6 className="mt-4 mb-1 text-base">{children}</h6>,
  p: ({ children }) => <p className="my-3">{children}</p>,
  ul: ({ children }) => (
    <ul className="marker:text-muted-foreground my-3 list-disc space-y-1.5 pl-6">
      {children}
    </ul>
  ),
  ol: ({ children, start }) => (
    <ol
      start={start}
      className="marker:text-muted-foreground my-3 list-decimal space-y-1.5 pl-6"
    >
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="pl-1 [&>p]:my-1.5">{children}</li>,
  strong: ({ children }) => (
    <strong className="font-semibold">{children}</strong>
  ),
  hr: () => <hr className="border-border my-6" />,
  blockquote: ({ children }) => (
    <blockquote className="border-border text-muted-foreground my-3 border-l-2 pl-4">
      {children}
    </blockquote>
  ),
  a: ({ href, children }) =>
    isHttpUrl(href) ? (
      <a href={href} target="_blank" rel="noopener noreferrer" className={LINK}>
        {children}
      </a>
    ) : (
      <span>{children}</span>
    ),
  // Loading a remote image could leak data through its URL, so link to it.
  img: ({ src, alt }) =>
    typeof src === "string" && isHttpUrl(src) ? (
      <a href={src} target="_blank" rel="noopener noreferrer" className={LINK}>
        {alt ? `Image: ${alt}` : "Open image"}
      </a>
    ) : null,
  code: ({ children }) => (
    <code className="bg-muted rounded px-1.5 py-0.5 font-mono text-sm [overflow-wrap:anywhere]">
      {children}
    </code>
  ),
  pre: ({ children }) => (
    <pre
      tabIndex={0}
      className="bg-muted focus-visible:ring-ring my-4 overflow-x-auto rounded-lg p-4 leading-relaxed outline-none focus-visible:ring-2 [&_code]:bg-transparent [&_code]:p-0 [&_code]:[overflow-wrap:normal]"
    >
      {children}
    </pre>
  ),
  table: ({ children }) => (
    <div
      tabIndex={0}
      className="focus-visible:ring-ring my-4 overflow-x-auto outline-none focus-visible:ring-2"
    >
      <table className="w-full text-left text-sm">{children}</table>
    </div>
  ),
  th: ({ children }) => (
    <th className="border-border border-b py-2 pr-6 align-bottom font-medium last:pr-0">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="border-border min-w-24 border-b py-2 pr-6 align-top last:pr-0">
      {children}
    </td>
  ),
};
