import 'server-only';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkSmartypants from 'remark-smartypants';
import rehypeSanitize from 'rehype-sanitize';
import rehypeSlug from 'rehype-slug';

const remarkPlugins = [remarkGfm, remarkSmartypants];
const rehypePlugins = [rehypeSanitize, rehypeSlug];

export default function Markdown({ children }: { children: string }) {
  return (
    <ReactMarkdown skipHtml remarkPlugins={remarkPlugins} rehypePlugins={rehypePlugins}>
      {children}
    </ReactMarkdown>
  );
}

// Render the index with the same parser and slugger as the body, so formatted
// or repeated headings keep their actual IDs. Only root-level H2s are indexed.
type TextNode = { type: string; value?: string; children?: TextNode[] };
function headingText(node: TextNode): string {
  return node.type === 'text' ? node.value ?? '' : (node.children ?? []).map(headingText).join('');
}

export function MarkdownIndex({ children }: { children: string }) {
  return (
    <ReactMarkdown
      skipHtml
      remarkPlugins={remarkPlugins}
      rehypePlugins={rehypePlugins}
      allowElement={(element, _index, parent) => parent?.type !== 'root' || element.tagName === 'h2'}
      components={{
        h2: ({ id, node }) => id && node ? <li><a href={`#${id}`}>{headingText(node)}</a></li> : null,
      }}
    >
      {children}
    </ReactMarkdown>
  );
}
