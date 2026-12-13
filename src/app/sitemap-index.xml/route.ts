import { sitemapNamespace, xmlResponse } from '@/lib/sitemap';
import { siteOrigin, withBase } from '@/lib/paths';

export const dynamic = 'force-static';

export function GET() {
  const sitemap = new URL(withBase('sitemap-0.xml'), siteOrigin);
  return xmlResponse(
    `<sitemapindex xmlns="${sitemapNamespace}"><sitemap><loc>${sitemap}</loc></sitemap></sitemapindex>`,
  );
}
