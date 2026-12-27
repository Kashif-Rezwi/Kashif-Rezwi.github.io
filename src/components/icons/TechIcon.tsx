import SkillConceptIcon from '@/components/icons/SkillConceptIcon';
import { withBase } from '@/lib/paths';

import { brandPaths } from '@/lib/brand-paths';

const conceptNames = [
  'sse',
  'webhooks',
  'storage',
  'background-jobs',
  'llm',
  'ai-agents',
  'context',
  'tool-calling',
  'rag',
  'prompt-eng',
] as const;

type ConceptIcon = (typeof conceptNames)[number];
export type TechIconName = keyof typeof brandPaths | ConceptIcon | 'react-flow';

function isConceptIcon(name: TechIconName): name is ConceptIcon {
  return conceptNames.some((concept) => concept === name);
}

function isBrandIcon(name: TechIconName): name is keyof typeof brandPaths {
  return Object.hasOwn(brandPaths, name);
}

export default function TechIcon({ name, size = 14 }: { name: TechIconName; size?: number }) {
  // React Flow uses a neutral inline mark until hover reveals the full-color asset.
  const path = isBrandIcon(name) ? brandPaths[name] : undefined;

  return (
    <>
      {name === 'react-flow' ? (
        <svg
          width={size}
          height={size}
          viewBox="0 0 157 157"
          fill="none"
          aria-hidden="true"
          focusable="false"
        >
          <g className="react-flow-neutral" stroke="currentColor" strokeWidth="7.29167">
            <rect x="88.5627" y="88.562" width="51.0417" height="51.0417" rx="7.29167" />
            <rect x="88.5627" y="15.6458" width="51.0417" height="51.0417" rx="7.29167" />
            <rect x="15.6458" y="88.562" width="51.0417" height="51.0417" rx="7.29167" />
            <rect x="15.6462" y="15.6463" width="51.0417" height="51.0417" rx="7.29167" />
            <path
              d="M66.687 41.166h21.875m25.521 25.521v21.875m-47.396 25.522h21.875"
              opacity="0.35"
              strokeWidth="3.64584"
            />
            <g fill="currentColor" stroke="none">
              <circle cx="66.687" cy="41.166" r="7.29167" />
              <circle cx="88.562" cy="41.166" r="7.29167" />
              <circle cx="114.084" cy="66.688" r="7.29167" />
              <circle cx="114.084" cy="88.563" r="7.29167" />
              <circle cx="66.687" cy="114.083" r="7.29167" />
              <circle cx="88.562" cy="114.083" r="7.29167" />
            </g>
          </g>
          <image
            className="react-flow-brand"
            href={withBase('icons/react-flow.svg')}
            width="157"
            height="157"
            visibility="hidden"
          />
        </svg>
      ) : path ? (
        <svg
          width={size}
          height={size}
          viewBox={name === 'bullmq' ? '38 80 179 95' : '0 0 24 24'}
          fill="currentColor"
          role="img"
          aria-hidden="true"
          focusable="false"
        >
          <path d={path} />
        </svg>
      ) : isConceptIcon(name) ? (
        <SkillConceptIcon name={name} size={size} />
      ) : null}
    </>
  );
}
