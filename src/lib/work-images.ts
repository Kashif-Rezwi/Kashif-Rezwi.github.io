import 'server-only';
import type { StaticImageData } from 'next/image';
import betterDev from '@/assets/work/better-dev.png';
import codeReviewAgent from '@/assets/work/code-review-agent.png';
import lingoAgent from '@/assets/work/lingo-agent.png';
import nanodes from '@/assets/work/nanodes.png';
import perplexity from '@/assets/work/perplexity.png';
import serverActiveIndicator from '@/assets/work/server-active-indicator.png';
import { withBase } from './paths';

const covers: Readonly<Record<string, StaticImageData>> = {
  'better-dev.png': betterDev,
  'code-review-agent.png': codeReviewAgent,
  'lingo-agent.png': lingoAgent,
  'nanodes.png': nanodes,
  'perplexity.png': perplexity,
  'server-active-indicator.png': serverActiveIndicator,
};

export function workImage(filename?: string) {
  return filename && Object.hasOwn(covers, filename) ? covers[filename] : undefined;
}

export function caseStudyImage(filename?: string) {
  const original = workImage(filename);
  if (!filename || !original) return undefined;

  return {
    src: withBase(`generated/work/${filename.replace(/\.png$/, '.avif')}`),
    width: 1200,
    height: Math.round((1200 * original.height) / original.width),
  };
}
