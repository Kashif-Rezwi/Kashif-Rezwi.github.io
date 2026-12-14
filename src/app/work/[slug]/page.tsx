import styles from './page.module.css';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPublishedEntry, getPublishedWork } from '@/lib/content/collections';
import Markdown from '@/lib/content/Markdown';
import { pageMetadata } from '@/lib/metadata';
import { workImage } from '@/lib/work-images';
import StaticImage from '@/components/ui/StaticImage';
import ProjectAction from '@/components/work/ProjectAction';
import Icon from '@/components/icons/Icon';
import { withBase } from '@/lib/paths';

// Case studies — one-to-one with the brief template (product-and-design-brief.md Part 2).
// Narrative copy source: docs/research/featured-project-research.md + evidence ledger.

interface Props {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return getPublishedWork().map(({ id }) => ({ slug: id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const match = getPublishedEntry(slug);
  if (!match) notFound();
  const { entry } = match;
  return pageMetadata(`work/${entry.id}/`, `${entry.data.title} · Kashif Rezwi`, entry.data.summary);
}

export default async function CaseStudyPage({ params }: Props) {
  const { slug } = await params;
  const match = getPublishedEntry(slug);
  if (!match) notFound();
  const { entry, prev, next } = match;
  const { title, roleLabel, period, status, summary, repo, demo, tech, cover, coverAscii } = entry.data;
  // Preserve the full-resolution cover for screenshots with interface text.
  const sources = cover ? workImage(cover).slice(-1) : undefined;

  return (
    <article className={styles['case-study']} data-case-study="">
      <header className={styles['case-hero']}>
        <div className="container-site">
          <div className={`${styles['case-hero-inner']} ${styles['glass-band']} glass-role-surface`}>
            {/* Breadcrumb + role label */}
            <div className={`${styles['case-hero-meta']} glass-settle`}>
              <a href={withBase('/#work')} className={styles['case-back']}>
                ← Work
              </a>
              <span className={styles['case-sep']} aria-hidden="true">
                ·
              </span>
              <span className="section-label">{roleLabel}</span>
            </div>

            <h1 className={`${styles['case-title']} animate-fade-up delay-100`}>{title}</h1>

            <p className={`${styles['case-period']} animate-fade-up delay-200`}>
              {period}
              <span className={styles['case-status-badge']}>{status}</span>
            </p>

            <p className={`${styles['case-summary']} animate-fade-up delay-300`}>{summary}</p>

            <div className={`${styles['case-links']} animate-fade-up delay-400`}>
              <a href={repo} className="btn-outline" target="_blank" rel="noopener noreferrer">
                View repo →
              </a>
              <ProjectAction
                href={demo}
                enabledClass={`${styles.btn} btn`}
                disabledClass={`${styles.btn} btn ${styles['is-disabled']}`}
                disabledLabel="Live demo"
              >
                Live demo →
              </ProjectAction>
            </div>
          </div>
        </div>
      </header>

      {sources ? (
        <div className="container-site">
          <figure className={styles['case-cover']}>
            <StaticImage
              sources={sources}
              alt={`${title} project screenshot`}
              loading="lazy"
              className={styles['case-cover-img']}
              style={{ color: 'inherit' }}
            />
          </figure>
        </div>
      ) : coverAscii ? (
        <div className="container-site">
          <figure
            className={`${styles['case-cover']} ${styles['case-cover--ascii']}`}
            tabIndex={0}
            aria-labelledby="architecture-caption"
          >
            <div className={styles['ascii-canvas']}>
              <pre className={styles['ascii-art']}>
                <code>{coverAscii}</code>
              </pre>
            </div>
            <figcaption id="architecture-caption" className="sr-only">
              {title} architecture diagram. The case study describes the workflow below.
            </figcaption>
          </figure>
        </div>
      ) : null}

      <div className={`container-site ${styles['case-body']}`}>
        {/* Main narrative */}
        <div className={styles['case-content']}>
          <div className="markdown reveal">
            <Markdown>{entry.content}</Markdown>
          </div>
        </div>

        {/* Sidebar (labelled region — avoids nesting a complementary `<aside>` inside <main>) */}
        <div className={styles['case-sidebar']} role="region" aria-label="Project details">
          {/* Tech stack */}
          <div className={`${styles['case-sidebar-card']} reveal glass-card glass-role-surface`}>
            <h2 className={styles['case-sidebar-label']}>Tech stack</h2>
            <ul className={styles['case-sidebar-tech']}>
              {tech.map((t) => (
                <li key={t} className="tech-tag">
                  {t}
                </li>
              ))}
            </ul>
          </div>

          {/* Links */}
          <div className={`${styles['case-sidebar-card']} reveal delay-100 glass-card glass-role-surface`}>
            <h2 className={styles['case-sidebar-label']}>Links</h2>
            <ul className={styles['case-sidebar-links']}>
              <li>
                <a
                  href={repo}
                  className={styles['case-sidebar-link']}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span className={styles['case-sidebar-link-icon']}>
                    <Icon name="repository" size={16} />
                  </span>
                  Repository
                </a>
              </li>
              <li>
                <ProjectAction
                  href={demo}
                  enabledClass={styles['case-sidebar-link']}
                  disabledClass={`${styles['case-sidebar-link']} ${styles['is-disabled']}`}
                >
                  <span className={styles['case-sidebar-link-icon']}>
                    <Icon name="external" size={16} />
                  </span>
                  Live demo
                </ProjectAction>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="container-site">
        <nav className={styles['case-nav']} aria-label="Case study navigation">
          <div className={styles['case-nav-item']}>
            {prev && (
              <a href={withBase(`work/${prev.id}/`)} className={`${styles['case-nav-link']}`}>
                <span className={styles['case-nav-dir']}>← Previous</span>
                <span className={styles['case-nav-name']}>{prev.data.title}</span>
              </a>
            )}
          </div>
          <div className={`${styles['case-nav-item']} ${styles['end']}`}>
            {next && (
              <a
                href={withBase(`work/${next.id}/`)}
                className={`${styles['case-nav-link']} ${styles['next']}`}
              >
                <span className={styles['case-nav-dir']}>Next →</span>
                <span className={styles['case-nav-name']}>{next.data.title}</span>
              </a>
            )}
          </div>
        </nav>
      </div>
    </article>
  );
}
