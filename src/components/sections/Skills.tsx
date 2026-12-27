import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import SkillDeck from './SkillDeck';
import { deckKeys } from '@/data/skill-keys';
import { spareKeycaps } from '@/data/spare-keycaps';
import { computeKeycapScatter } from '@/lib/keycap-scatter';
import { withBase } from '@/lib/paths';
import styles from './Skills.module.css';
import SectionHeader from '@/components/ui/SectionHeader';

import type { TechGroup } from '@/types/skills';

const modelVersion = createHash('sha256')
  .update(readFileSync(join(process.cwd(), 'public/skills/headless-13.glb')))
  .digest('hex')
  .slice(0, 8);

export default function Skills({ technicalSkills }: {
  technicalSkills: TechGroup[];
}) {
  const coreKeys = deckKeys(technicalSkills);
  const allCaps = spareKeycaps(technicalSkills);
  const allLayout = computeKeycapScatter(allCaps);

  return (
    <section id="skills" className={`section-block ${styles['skills-bg']}`}>
      <div className="container-site">
        <SectionHeader label="Skills" title="What I work with" />
        <SkillDeck
          keys={coreKeys}
          allCaps={allCaps}
          allLayout={allLayout}
          modelUrl={withBase(`skills/headless-13.glb?v=${modelVersion}`)}
        />
      </div>
    </section>
  );
}
