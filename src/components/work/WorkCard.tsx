import { workImage } from '@/lib/work-images';
import styles from './WorkCard.module.css';
import ActionButton from '@/components/ui/ActionButton';
import StaticImage from '@/components/ui/StaticImage';
import TechnologyItem from '@/components/ui/TechnologyItem';
import type { Work } from '@/lib/content/schemas';
import ProjectAction from './ProjectAction';
import Icon from '@/components/icons/Icon';

type Props = Pick<Work, 'title' | 'roleLabel' | 'period' | 'status' | 'summary' | 'repo' | 'demo' | 'tech' | 'cover'> & {
  href: string;
};

export default function WorkCard(props: Props) {
  const { title, roleLabel, period, status, summary, repo, demo, tech, href, cover } = props;
  const sources = cover ? workImage(cover) : [];
  const coverSrc = sources.at(-1);
  // The authored Code Review Agent cover pairs two screens. Show the review
  // result at a useful scale here; the case study retains the entire cover.
  const reviewDetail = cover === 'code-review-agent.png';
  const sizes = reviewDetail
    ? '(min-width: 1200px) 1100px, (min-width: 748px) calc(100vw - 68px), calc(200vw - 64px)'
    : '(min-width: 1200px) 542px, (min-width: 748px) calc((100vw - 68px) / 2), calc(100vw - 32px)';

  const VISIBLE_TECH = 3;
  const visibleTech = tech.slice(0, VISIBLE_TECH);
  const hiddenTechCount = tech.length - visibleTech.length;

  return (
    <article className={`${styles['work-card']} glass-card glass-role-surface`}>
      {coverSrc && (
        <div
          className={`${styles['work-card-cover']}${reviewDetail ? ` ${styles['work-card-cover--detail']}` : ''}`}
          data-wordmark-surface="dark"
        >
          <StaticImage
            className={styles['work-card-screenshot']}
            sources={sources}
            sizes={sizes}
            alt={reviewDetail ? `${title} review results (cropped preview)` : `${title} screenshot preview`}
            loading="lazy"
          />
        </div>
      )}
      <div className={styles['work-card-body']}>
        <header className={styles['work-card-header']}>
          <h3 className={styles['work-card-title']}>
            <a href={href}>{title}</a>
          </h3>
          <div className={styles['work-card-meta-row']}>
            <span>{roleLabel} · {period}</span>
            <span className={styles['work-card-status']}>{status}</span>
          </div>
        </header>

        <p className={styles['work-card-summary']}>{summary}</p>

        <ul
          className={styles['work-card-tech']}
          role="list"
          aria-label={`Key technologies in ${title}; full list in the case study`}
        >
          {visibleTech.map(name => <TechnologyItem key={name} name={name} tag />)}
          {hiddenTechCount > 0 && (
            <li>
              <a
                className={styles['work-card-tech-more']}
                href={`${href}#tech-stack`}
                aria-label={`${hiddenTechCount} more technologies, see the ${title} tech stack`}
              >
                +{hiddenTechCount} more ↗
              </a>
            </li>
          )}
        </ul>

        <footer className={styles['work-card-actions']}>
          <ActionButton
            href={href}
            label="Read case study"
            variant="outline"
            size="sm"
            arrow="right"
            className={styles['work-card-primary']}
          />
          <a
            href={repo}
            className={`${styles['work-card-link']} link-retract`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Icon name="repository" size={14} />
            Repo
          </a>
          <ProjectAction
            href={demo}
            enabledClass={`${styles['work-card-link']} link-retract`}
            disabledClass={styles['is-disabled']}
            disabledLabel="No live demo"
          >
            <Icon name="external" size={14} />
            Live demo
          </ProjectAction>
        </footer>
      </div>
    </article>
  );
}
