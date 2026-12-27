import SkillConceptIcon, { type SkillConceptIconName } from '@/components/icons/SkillConceptIcon';
import { withBase } from '@/lib/paths';
import { brandPaths } from '@/lib/brand-paths';

export type TechIconName = keyof typeof brandPaths | SkillConceptIconName | 'react-flow';

function isBrandIcon(name: TechIconName): name is keyof typeof brandPaths {
  return Object.hasOwn(brandPaths, name);
}

export default function TechIcon({ name, size = 14 }: { name: TechIconName; size?: number }) {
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

  if (isBrandIcon(name)) {
    return (
      <svg
        width={size}
        height={size}
        viewBox={name === 'bullmq' ? '38 80 179 95' : '0 0 24 24'}
        fill="currentColor"
        role="img"
        aria-hidden="true"
        focusable="false"
      >
        <path d={brandPaths[name]} />
      </svg>
    );
  }

  return <SkillConceptIcon name={name} size={size} />;
}
