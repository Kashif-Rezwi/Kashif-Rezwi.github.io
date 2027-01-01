import styles from './Work.module.css';
import WorkCard from '@/components/work/WorkCard';
import ProjectRow from '@/components/work/ProjectRow';
import GitHubContributions from '@/components/work/GitHubContributions';
import SectionHeader from '@/components/ui/SectionHeader';
import { withBase } from '@/lib/paths';

import type { Work as WorkData } from '@/lib/content/schemas';

type Entry = { id: string; data: WorkData };

export default function Work({ entries }: { entries: Entry[] }) {
  const featured = entries.filter(({ data }) => data.order <= 4);
  const secondary = entries.filter(({ data }) => data.order > 4);

  return (
    <section id="work" className={`section-block ${styles['work-bg']}`}>
      <div className="container-site">
        <SectionHeader
          label="Projects"
          title="Things I’ve built"
          subtitle="Personal projects in AI applications, learning, and developer tools."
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

        <div className={`${styles['more-projects']} reveal glass-role-surface`}>
          <h3 className={styles['more-projects-label']}>More projects</h3>
          <ul className={styles['more-projects-list']}>
            {secondary.map(({ id, data }) => (
              <ProjectRow
                key={id}
                name={data.title}
                typeLabel={data.roleLabel}
                period={data.period}
                status={data.status}
                links={[
                  { href: withBase(`work/${id}/`), label: 'Read case study', icon: 'case-study', internal: true },
                  { href: data.repo, label: 'Repo', icon: 'repository' },
                  { href: data.demo, label: 'Live demo', icon: 'external' },
                ]}
              >
                {data.summary}
              </ProjectRow>
            ))}
          </ul>
        </div>

        <GitHubContributions />
      </div>
    </section>
  );
}
