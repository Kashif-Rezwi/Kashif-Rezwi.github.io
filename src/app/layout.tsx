import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import Footer from '@/components/layout/Footer';
import Header from '@/components/layout/Header';
import SiteEnhancements from '@/components/interactive/SiteEnhancements';
import { pageMetadata } from '@/lib/metadata';
import { siteOrigin, withBase } from '@/lib/paths';
import '@/styles/global.css';

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  ...pageMetadata('404/', '404 · Page not found · Kashif Rezwi', "That page doesn't exist."),
  icons: {
    icon: { url: withBase('favicon.ico'), type: 'image/x-icon' },
    apple: withBase('apple-touch-icon.png'),
  },
  manifest: withBase('manifest.webmanifest'),
};

export const viewport: Viewport = { colorScheme: 'dark light' };

// Apply the explicit preference before the initial paint and before hydration.
const initializeTheme = `
try {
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
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <SiteEnhancements />
      </body>
    </html>
  );
}
