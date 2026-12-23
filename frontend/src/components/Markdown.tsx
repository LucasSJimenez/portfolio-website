import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import rehypeSanitize from "rehype-sanitize";
import remarkGfm from "remark-gfm";

export interface MarkdownProps {
  children: string;
}

/**
 * Renders Markdown. Raw HTML is not parsed (react-markdown default), and the
 * tree is sanitized BEFORE highlighting, so highlight classes are added by
 * trusted code after untrusted content has been cleaned.
 */
export function Markdown({ children }: MarkdownProps) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[rehypeSanitize, [rehypeHighlight, { detect: false }]]}
      components={{
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        img: ({ node, alt, ...props }) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img {...props} alt={alt ?? ""} loading="lazy" />
        ),
      }}
    >
      {children}
    </ReactMarkdown>
  );
}

export default Markdown;
