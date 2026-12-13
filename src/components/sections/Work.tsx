import styles from './Work.module.css';
/**
 * R5-6 section partition: Selected work (was part of index.astro).
 * Styles relocated verbatim from index.astro's scoped block.
 */
import WorkCard from '@/components/work/WorkCard';
import ProjectRow from '@/components/work/ProjectRow';
import GitHubContributions from '@/components/work/GitHubContributions';
import SectionHeader from '@/components/ui/SectionHeader';
import { withBase } from '@/lib/paths';

import type { Work as WorkData } from '@/lib/content/schemas';

interface Props {
  featured: Array<{ id: string; data: WorkData }>;
}

export default function Work(props: Props) {
  const { featured } = props;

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
            <ProjectRow
              name="Nanodes"
              typeLabel="Personal project"
              links={[
                {
                  href: withBase('work/nanodes/'),
                  label: 'Read case study',
                  icon: 'case-study',
                  internal: true,
                },
                { href: 'https://github.com/Kashif-Rezwi/nanodes', label: 'Repo', icon: 'repository' },
                { href: 'https://nanodes.vercel.app/', label: 'Live', icon: 'external' },
              ]}
            >
              An open-source library for adding expressive glyph displays to websites, turning text and SVG
              silhouettes into glowing character grids with diagonal shimmer transitions.
            </ProjectRow>
            <ProjectRow
              name="Interactive Lessons"
              typeLabel="Personal project"
              links={[
                {
                  href: withBase('work/interactive-lessons/'),
                  label: 'Read case study',
                  icon: 'case-study',
                  internal: true,
                },
                {
                  href: 'https://github.com/Kashif-Rezwi/interactive-lessons',
                  label: 'Repo',
                  icon: 'repository',
                },
                // No public demo yet (case study: "no public demo or hosted
                // deployment") — disabled slot keeps the row anatomy consistent.
                { label: 'Live', icon: 'external', disabled: true },
              ]}
            >
              Documentation-first, agent-governed pipeline that turns technical course material into
              rigorously evaluated, interactive HTML lessons.
            </ProjectRow>
            <ProjectRow
              name="LingoAgent"
              typeLabel="Personal project"
              links={[
                {
                  href: withBase('work/lingo-agent/'),
                  label: 'Read case study',
                  icon: 'case-study',
                  internal: true,
                },
                { href: 'https://github.com/Kashif-Rezwi/lingo-agent', label: 'Repo', icon: 'repository' },
                { href: 'https://lingo-agent.vercel.app', label: 'Live', icon: 'external' },
              ]}
            >
              Full-stack AI agent pipeline for Next.js App Router repos — 7 deterministic tools, E2B sandbox
              execution, Babel AST extraction, auto PR with preview deploy.
            </ProjectRow>
          </ul>
        </div>

        {/* Public GitHub contribution calendar (build-time snapshot, local SVG) */}
        <GitHubContributions />
      </div>
    </section>
  );
}
