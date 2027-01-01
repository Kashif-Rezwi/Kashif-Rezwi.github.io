import SkillConceptIcon, { isSkillConceptIconName, type SkillConceptIconName } from '@/components/icons/SkillConceptIcon';
import { withBase } from '@/lib/paths';
import type { brandPaths } from '@/lib/brand-paths';

type BrandIconName = keyof typeof brandPaths;
export type TechIconName = BrandIconName | SkillConceptIconName | 'react-flow';
export type BrandPathLookup = Partial<Record<BrandIconName, string>>;

export function BrandGlyph({ path, size = 14, viewBox = '0 0 24 24' }: { path: string; size?: number; viewBox?: string }) {
  return (
    <svg width={size} height={size} viewBox={viewBox} fill="currentColor" role="img" aria-hidden="true" focusable="false">
      <path d={path} />
    </svg>
  );
}

export default function TechIcon({ name, paths, size = 14 }: { name: TechIconName; paths: BrandPathLookup; size?: number }) {
  if (name === 'react-flow') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 157 157"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        <image href={withBase('icons/react-flow.svg')} width="157" height="157" />
      </svg>
    );
  }

  if (isSkillConceptIconName(name)) return <SkillConceptIcon name={name} size={size} />;

  const path = paths[name];
  if (!path) return null;
  return <BrandGlyph path={path} size={size} viewBox={name === 'bullmq' ? '38 80 179 95' : undefined} />;
}
