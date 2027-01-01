import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import SkillDeck from './SkillDeck';
import { deckKeys } from '@/data/skill-keys';
import { skillInventory } from '@/data/spare-keycaps';
import { spareKeycaps } from '@/data/skill-inventory';
import { computeSkillKeycapLayout } from '@/lib/keycap-scatter';
import { withBase } from '@/lib/paths';
import styles from './Skills.module.css';
import SectionHeader from '@/components/ui/SectionHeader';

import type { TechGroup } from '@/types/skills';

const modelVersion = createHash('sha256')
  .update(readFileSync(join(process.cwd(), 'public/skills/headless-13.glb')))
  .digest('hex')
  .slice(0, 8);

const internalsVersion = createHash('sha256')
  .update(readFileSync(join(process.cwd(), 'public/skills/headless-13-internals.glb')))
  .digest('hex')
  .slice(0, 8);

export default function Skills({ technicalSkills }: {
  technicalSkills: TechGroup[];
}) {
  const coreKeys = deckKeys(technicalSkills);
  const inventory = skillInventory(technicalSkills);
  const allLayout = computeSkillKeycapLayout(spareKeycaps(inventory));

  return (
    <section id="skills" className={`section-block ${styles['skills-bg']}`}>
      <div className="container-site">
        <SectionHeader label="Skills" title="What I work with" />
        <SkillDeck
          inventory={inventory}
          keys={coreKeys}
          allLayout={allLayout}
          modelUrl={withBase(`skills/headless-13.glb?v=${modelVersion}`)}
          internalsUrl={withBase(`skills/headless-13-internals.glb?v=${internalsVersion}`)}
        />
        <noscript>
          <style>{'#skills [data-skill-art], #skills [data-skill-toolbar], #skills [data-skill-detail] { display: none; } #skills [data-skill-rail] { block-size: auto; } #skills [data-stack-list] { flex: none; overflow: visible; }'}</style>
          <details>
            <summary>All technical skills</summary>
            {technicalSkills.map((group) => <div key={group.category}><h3>{group.category}</h3><ul>{group.items.map((item) => <li key={item.name}>{item.name}</li>)}</ul></div>)}
          </details>
        </noscript>
      </div>
    </section>
  );
}
