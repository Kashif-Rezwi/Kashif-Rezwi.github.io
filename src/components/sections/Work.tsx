import styles from './Work.module.css';
import WorkCard from '@/components/work/WorkCard';
import ProjectRow from '@/components/work/ProjectRow';
import GitHubContributions from '@/components/work/GitHubContributions';
import SectionHeader from '@/components/ui/SectionHeader';
import { withBase } from '@/lib/paths';

import type { Work as WorkData } from '@/lib/content/schemas';

type Entry = { id: string; data: WorkData };

const compactDescriptions: Partial<Record<string, string>> = {
  nanodes: 'An open-source library for adding expressive glyph displays to websites, turning text and SVG silhouettes into glowing character grids with diagonal shimmer transitions.',
  'interactive-lessons': 'Documentation-first, agent-governed pipeline that turns technical course material into rigorously evaluated, interactive HTML lessons.',
  'lingo-agent': 'Full-stack AI agent pipeline for Next.js App Router repos — 7 deterministic tools, E2B sandbox execution, Babel AST extraction, auto PR with preview deploy.',
};

export default function Work({ entries }: { entries: Entry[] }) {
  const featured = entries.filter(({ data }) => data.order <= 4);
  const secondary = entries.filter(({ data }) => data.order > 4);

  return (
    <section id="work" className={`section-block ${styles['work-bg']}`}>
      <div className="container-site">
        <SectionHeader
          label="Projects"
          title="Things I've built"
          subtitle="AI products and developer tools, built as personal projects with live demos."
        />

        <div className={styles['work-grid']}>
          {featured.map((entry, i) => (
            <div key={entry.id} className={`reveal delay-${(i + 1) * 100}`}>
              <WorkCard
                title={entry.data.title}
                roleLabel={entry.data.roleLabel}
                period={entry.data.period}
                status={entry.data.status}
                summary={entry.data.summary}
                repo={entry.data.repo}
                demo={entry.data.demo}
                tech={entry.data.tech}
                href={withBase(`work/${entry.id}/`)}
                cover={entry.data.cover}
              />
            </div>
          ))}
        </div>

        {/* More projects compact list */}
        <div className={`${styles['more-projects']} reveal glass-role-surface`}>
          <h3 className={styles['more-projects-label']}>More projects</h3>
          <ul className={styles['more-projects-list']}>
            {secondary.map(({ id, data }) => (
              <ProjectRow
                key={id}
                name={data.title}
                typeLabel={data.roleLabel}
                links={[
                  { href: withBase(`work/${id}/`), label: 'Read case study', icon: 'case-study', internal: true },
                  { href: data.repo, label: 'Repo', icon: 'repository' },
                  { href: data.demo, label: 'Live', icon: 'external' },
                ]}
              >
                {compactDescriptions[id] ?? data.summary}
              </ProjectRow>
            ))}
          </ul>
        </div>

        {/* Public GitHub contribution calendar (build-time snapshot, local SVG) */}
        <GitHubContributions />
      </div>
    </section>
  );
}
