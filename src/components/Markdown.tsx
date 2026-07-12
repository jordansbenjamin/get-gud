import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import "./Markdown.css";

interface MarkdownProps {
  children: string;
}

/**
 * Renders card question/answer markdown. Uses react-markdown (no
 * dangerouslySetInnerHTML) with GFM for tables, strikethrough, and fenced code.
 */
export function Markdown({ children }: MarkdownProps) {
  return (
    <div className="markdown">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown>
    </div>
  );
}
