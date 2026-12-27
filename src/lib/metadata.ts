import 'server-only';
import type { Metadata } from 'next';
import { basePath, siteOrigin, withBase } from './paths';

export const isPreview = process.env.PUBLIC_PREVIEW === '1' || Boolean(basePath);

export function pageMetadata(path: string, title: string, description: string): Metadata {
  const canonical = new URL(withBase(path), siteOrigin);
  const image = new URL(withBase('og.png'), siteOrigin);

  return {
    title,
    description,
    alternates: { canonical: canonical.href },
    robots: isPreview ? 'noindex' : undefined,
    openGraph: { type: 'website', url: canonical, title, description, images: [image] },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}
