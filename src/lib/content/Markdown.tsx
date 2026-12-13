import 'server-only';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkSmartypants from 'remark-smartypants';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import rehypeSlug from 'rehype-slug';

const schema = {
  ...defaultSchema,
  attributes: {
    ...defaultSchema.attributes,
    a: [
      ...(defaultSchema.attributes?.a ?? []),
      // Preserve the existing Nanodes playground link's accent color.
      ['style', 'color: var(--color-accent-text)'],
    ],
  },
};

export default function Markdown({ children }: { children: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkSmartypants]}
      rehypePlugins={[rehypeRaw, [rehypeSanitize, schema], rehypeSlug]}
    >
      {children}
    </ReactMarkdown>
  );
}
