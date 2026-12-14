import { sitemapNamespace, sitemapUrls, xmlResponse } from '@/lib/sitemap';

export const dynamic = 'force-static';

export function GET() {
  const urls = sitemapUrls()
    .map((url) => `<url><loc>${url}</loc></url>`)
    .join('');
  return xmlResponse(`<urlset xmlns="${sitemapNamespace}">${urls}</urlset>`);
}
