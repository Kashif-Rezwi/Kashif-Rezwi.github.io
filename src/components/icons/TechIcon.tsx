/** Filled brand icon paths (official simple-icons, plus custom glyphs where no
 * official brand exists). Decorative only; pair with a visible text label.
 * BullMQ vector adapted from https://github.com/gui-bus/TechIcons (MIT License).
 * Copyright (c) 2023 Guilherme Bustamante
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
import SkillConceptIcon from '@/components/icons/SkillConceptIcon';
import { withBase } from '@/lib/paths';

import { brandPaths } from '@/lib/brand-paths';

const conceptNames = [
  'sse',
  'webhooks',
  'storage',
  'background-jobs',
  'llm',
  'context',
  'tool-calling',
  'rag',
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
          {/* A neutral version of the official mark is visible even before styles load. */}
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
