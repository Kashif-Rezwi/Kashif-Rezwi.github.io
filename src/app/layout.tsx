import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import Footer from '@/components/layout/Footer';
import Header from '@/components/layout/Header';
import ElasticCursor from '@/components/interactive/ElasticCursor';
import SiteEnhancements from '@/components/interactive/SiteEnhancements';
import { isPreview } from '@/lib/metadata';
import { siteOrigin, withBase } from '@/lib/paths';
import '@/styles/global.css';

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  robots: isPreview ? "noindex" : undefined,
  icons: {
    icon: { url: withBase('favicon.ico?v=skeleton-headshot'), type: 'image/x-icon' },
    apple: withBase('apple-touch-icon.png'),
  },
  manifest: withBase('manifest.webmanifest'),
};

export const viewport: Viewport = { colorScheme: 'dark light' };

// Apply a saved theme before paint to avoid a color flash.
const initializeTheme = `
try {
  if (localStorage.getItem('portfolio-motion') === 'paused') {
    document.documentElement.setAttribute('data-motion-paused', '');
  }
  const query = new URLSearchParams(location.search).get('theme');
  const theme = query === 'light' || query === 'dark' ? query : localStorage.getItem('portfolio-theme');
  if (theme === 'light' || theme === 'dark') {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  }
} catch {}
`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: initializeTheme }} />
      </head>
      <body>
        <Header />
        <main id="main" tabIndex={-1} data-focus-goo-tab-only="">{children}</main>
        <Footer />
        <SiteEnhancements />
        <ElasticCursor />
      </body>
    </html>
  );
}
