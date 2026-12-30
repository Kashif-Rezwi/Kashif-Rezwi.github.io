import { isPreview } from '@/lib/metadata';
import { siteOrigin, withBase } from '@/lib/paths';

export const dynamic = 'force-static';

export function GET() {
  const sitemap = new URL(withBase('sitemap-index.xml'), siteOrigin);
  return new Response(`User-agent: *\nDisallow:\n${isPreview ? '' : `Sitemap: ${sitemap}\n`}`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
