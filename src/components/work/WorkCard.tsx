import { workImage } from '@/lib/work-images';
import styles from './WorkCard.module.css';
/**
 * Featured work card — R3-C normalized anatomy.
 * Order is contractual: media → role/status → title → summary → tech → actions.
 * Card and case study use the same screenshot registry.
 */
import Icon from '@/components/icons/Icon';

interface Props {
  title: string;
  roleLabel: string;
  period: string;
  status: string;
  summary: string;
  repo: string;
  demo?: string;
  tech: string[];
  href: string;
  cover?: string; // filename inside src/assets/work/
}

export default function WorkCard(props: Props) {
  const { title, roleLabel, period, status, summary, repo, demo, tech, href, cover } = props;
  const coverSrc = workImage(cover);

  // 16:9 cover frame. Covers at/above frame aspect keep the default
  // contain + blurred-filler letterbox. Covers taller than the frame (e.g.
  // the 4:3 Server Active Indicator capture) fill the frame edge-to-edge by
  // cropping from the bottom only — the top of the screenshot (header/banner
  // region) stays fully visible with no bars. The case-study page always
  // renders the full image; this fit policy is card-only.
  const FRAME_ASPECT = 16 / 9;
  const ASPECT_TOLERANCE = 0.02;
  const cropToFrame =
    coverSrc !== undefined && coverSrc.width / coverSrc.height < FRAME_ASPECT - ASPECT_TOLERANCE;

  // Keep the tech block to one row everywhere: fewer tags on narrow cards.
  const VISIBLE_TECH = 3;
  const visibleTech = tech.slice(0, VISIBLE_TECH);
  const hiddenTechCount = tech.length - visibleTech.length;

  return (
    <article className={`${styles['work-card']} work-card glass-card glass-role-surface`}>
      {coverSrc && (
        <div
          className={`${styles['work-card-cover']}${cropToFrame ? ` ${styles['work-card-cover--fit']}` : ''}`}
        >
          {!cropToFrame && (
            <img
              className={styles['work-card-filler']}
              src={coverSrc.src}
              alt=""
              aria-hidden="true"
              loading="lazy"
              width={coverSrc.width}
              height={coverSrc.height}
            />
          )}
          <img
            className={styles['work-card-screenshot']}
            src={coverSrc.src}
            alt={`${title} screenshot`}
            loading="lazy"
            width={coverSrc.width}
            height={coverSrc.height}
          />
        </div>
      )}
      <div className={styles['work-card-body']}>
        <header className={styles['work-card-header']}>
          <div className={styles['work-card-meta-row']}>
            <span className="section-label">{roleLabel}</span>
            <span className={styles['work-card-status']}>{status}</span>
          </div>
          <h3 className={styles['work-card-title']}>
            <a href={href}>{title}</a>
          </h3>
          <p className={styles['work-card-period']}>{period}</p>
        </header>

        <p className={styles['work-card-summary']}>{summary}</p>

        <ul
          className={styles['work-card-tech']}
          aria-label={`Key technologies in ${title}; full list in the case study`}
        >
          {visibleTech.map((t) => (
            <li key={t} className="tech-tag">
              {t}
            </li>
          ))}
          {hiddenTechCount > 0 && (
            <li>
              <a
                className={styles['work-card-tech-more']}
                href={href}
                aria-label={`${hiddenTechCount} more technologies, see the ${title} case study`}
              >
                +{hiddenTechCount} more
              </a>
            </li>
          )}
        </ul>

        <footer className={styles['work-card-actions']}>
          <a href={href} className={`btn-outline ${styles['work-card-primary']}`}>
            Read case study{' '}
            <span className={styles['arrow']} aria-hidden="true">
              →
            </span>
          </a>
          <a
            href={repo}
            className={`${styles['work-card-link']} link-accent`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Icon name="repository" size={14} />
            Repo
          </a>
          {
            /* Live slot always renders (DL-104): enabled when `demo` exists,
                 otherwise a dimmed non-interactive span — a demo-less card can never
                 produce a ragged actions row. */
            demo ? (
              <a
                href={demo}
                className={`${styles['work-card-link']} link-accent`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Icon name="external" size={14} />
                Live
              </a>
            ) : (
              <span
                className={`${styles['work-card-link']} ${styles['is-disabled']}`}
                aria-disabled="true"
                title="Not deployed yet"
              >
                <Icon name="external" size={14} />
                Live
              </span>
            )
          }
        </footer>
      </div>
    </article>
  );
}
