import 'server-only';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkSmartypants from 'remark-smartypants';
import rehypeSanitize from 'rehype-sanitize';
import rehypeSlug from 'rehype-slug';

export default function Markdown({ children }: { children: string }) {
  return (
    <ReactMarkdown
      skipHtml
      remarkPlugins={[remarkGfm, remarkSmartypants]}
      rehypePlugins={[rehypeSanitize, rehypeSlug]}
    >
      {children}
    </ReactMarkdown>
  );
}
