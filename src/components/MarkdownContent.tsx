import ReactMarkdown from "react-markdown";
import { safeEditorialUrl } from "@/lib/editorial";

/** No raw HTML, remote tracking images, embedded frames or executable links. */
export function MarkdownContent({ content }: { content: string }) {
  return (
    <div className="space-y-3 break-words text-sm leading-relaxed [&_h1]:text-lg [&_h2]:text-base [&_h3]:font-semibold [&_li]:ml-5 [&_ol]:list-decimal [&_ul]:list-disc [&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:bg-muted [&_pre]:p-3 [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-3">
      <ReactMarkdown skipHtml disallowedElements={["img"]} urlTransform={safeEditorialUrl}
        components={{ a: ({ href, children }) => href ? <a href={href} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" className="text-primary underline">{children}</a> : <span>{children}</span> }}>
        {content}
      </ReactMarkdown>
    </div>
  );
}