import { getPublishedWork } from '@/lib/content/collections';
import { siteOrigin, withBase } from './paths';

export const xmlHeader = '<?xml version="1.0" encoding="UTF-8"?>';
export const sitemapNamespace = 'http://www.sitemaps.org/schemas/sitemap/0.9';

export function xmlResponse(xml: string) {
  return new Response(`${xmlHeader}${xml}`, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
}

export function sitemapUrls() {
  const paths = ['', 'resume/', ...getPublishedWork().map(({ id }) => `work/${encodeURIComponent(id)}/`)];
  return paths.sort().map((path) => new URL(withBase(path), siteOrigin).href);
}
