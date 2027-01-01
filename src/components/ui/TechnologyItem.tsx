import 'server-only';
import type { CSSProperties } from 'react';
import TechIcon, { BrandGlyph, type TechIconName } from '@/components/icons/TechIcon';
import StackConceptIcon from '@/components/icons/StackConceptIcon';
import { technicalSkills } from '@/data/skills';
import { brandPaths } from '@/lib/brand-paths';
import { skillIconColor } from '@/lib/skill-icon-color';
import { stackBrandIcons } from '@/lib/stack-brand-icons';
import { withBase } from '@/lib/paths';

const sharedMarks = new Map<string, { icon: TechIconName; color: string; colorLight?: string }>([
  ...technicalSkills.flatMap(({ items }) => items.map(item => [item.name, item] as const)),
  ['Vercel', { icon: 'vercel', color: '#000000', colorLight: '#ffffff' }],
]);

const aliases = new Map([
  ['React 19', 'React'],
  ['WebSocket', 'WebSockets'],
  ['LLM Inference Integration', 'LLM Inference'],
  ['Vercel AI SDK', 'Vercel'],
  ['GitHub API', 'GitHub'],
  ['GitHub OAuth', 'GitHub'],
]);

const brandImages = new Map([
  ['Playwright', 'playwright.svg'],
  ['Zustand', 'zustand.png'],
]);

export default function TechnologyItem({ name, tag = false }: { name: string; tag?: boolean }) {
  const markName = aliases.get(name) ?? name;
  const shared = sharedMarks.get(markName);
  const extra = stackBrandIcons.get(markName);
  const image = brandImages.get(markName);
  const brand = shared?.color ?? extra?.color;
  const style = brand ? {
    '--stack-icon-light': skillIconColor(brand, false),
    '--stack-icon-dark': skillIconColor(shared?.colorLight ?? brand, true),
  } as CSSProperties : undefined;

  return (
    <li className={tag ? 'tech-item tech-tag' : 'tech-item'} style={style}>
      {shared && <TechIcon name={shared.icon} paths={brandPaths} />}
      {extra && <BrandGlyph path={extra.path} />}
      {image && (
        <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <image href={withBase(`icons/stack/${image}`)} width="24" height="24" />
        </svg>
      )}
      {!shared && !extra && !image && <StackConceptIcon name={name} />}
      <span>{name}</span>
    </li>
  );
}
