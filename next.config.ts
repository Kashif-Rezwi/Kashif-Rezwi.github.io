import type { NextConfig } from 'next';
import { basePath } from './src/lib/paths';

const config = {
  output: 'export',
  basePath,
  // Keep the companion preview workflow's existing artifact directory.
  ...(basePath ? { distDir: 'dist' } : {}),
  trailingSlash: true,
  images: { unoptimized: true },
  devIndicators: false,
  agentRules: false,
  experimental: {
    agentUpgrade: false,
    // Rebuild the PostCSS worker on startup so it cannot reuse stale imports
    // from a previous development session or dependency install.
    turbopackFileSystemCacheForDev: false,
  },
} satisfies NextConfig;

export default config;
