import type { NextConfig } from 'next';
import { basePath } from './src/lib/paths';

const config = {
  output: 'export',
  basePath,
  // Expose only the normalized, public URL prefix to hydrated components.
  env: { PREVIEW_BASE: basePath },
  // The companion Pages workflow uploads dist/.
  ...(basePath ? { distDir: 'dist' } : {}),
  trailingSlash: true,
  images: { unoptimized: true },
  devIndicators: false,
  agentRules: false,
  experimental: {
    agentUpgrade: false,
    // Disable the dev disk cache to avoid stale PostCSS worker imports (DL-147).
    turbopackFileSystemCacheForDev: false,
  },
} satisfies NextConfig;

export default config;
