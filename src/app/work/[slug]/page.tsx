import styles from './page.module.css';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPublishedWork } from '@/lib/content/collections';
import Markdown from '@/lib/content/Markdown';
import { pageMetadata } from '@/lib/metadata';
import { caseStudyImage } from '@/lib/work-images';
import Image from 'next/image';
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
  const entry = getPublishedWork().find(({ id }) => id === slug);
  if (!entry) notFound();
  return pageMetadata(`work/${entry.id}/`, `${entry.data.title} · Kashif Rezwi`, entry.data.summary);
}

export default async function CaseStudyPage({ params }: Props) {
  const { slug } = await params;
  const allEntries = getPublishedWork();
  const entry = allEntries.find(({ id }) => id === slug);
  if (!entry) notFound();

  const { title, roleLabel, period, status, summary, repo, demo, tech, cover, coverAscii } = entry.data;
  const coverSrc = caseStudyImage(cover);
  const currentIndex = allEntries.findIndex((e) => e.id === entry.id);
  const prev = currentIndex > 0 ? allEntries[currentIndex - 1] : null;
  const next = currentIndex < allEntries.length - 1 ? allEntries[currentIndex + 1] : null;

  return (
    <article className={styles['case-study']}>
      {/* =========================================================
               Page header / hero
          ========================================================= */}
      <div className={styles['case-hero']}>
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
              {
                /* Live slot always renders: enabled when `demo` exists, otherwise a
                     dimmed non-interactive span (aria-disabled + tooltip) so the
                     actions-row anatomy is identical across case studies. */
                demo ? (
                  <a href={demo} className={`${styles['btn']} btn`} target="_blank" rel="noopener noreferrer">
                    Live demo →
                  </a>
                ) : (
                  <span
                    className={`${styles['btn']} btn ${styles['is-disabled']}`}
                    aria-disabled="true"
                    title="Not deployed yet"
                  >
                    Live demo
                  </span>
                )
              }
            </div>
          </div>
        </div>
      </div>

      {/* =========================================================
               Cover image / ASCII cover
          ========================================================= */}
      {coverSrc ? (
        <div className="container-site">
          <figure className={styles['case-cover']}>
            <Image
              src={coverSrc}
              alt={`${title} project screenshot`}
              loading="lazy"
              className={styles['case-cover-img']}
              style={{ color: 'inherit' }}
            />
          </figure>
        </div>
      ) : coverAscii ? (
        <div className="container-site">
          <figure className={`${styles['case-cover']} ${styles['case-cover--ascii']}`}>
            <div className={styles['ascii-canvas']}>
              <pre className={styles['ascii-art']}>
                <code>{coverAscii}</code>
              </pre>
            </div>
          </figure>
        </div>
      ) : null}

      {/* =========================================================
               Body content
          ========================================================= */}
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
              {demo ? (
                <li>
                  <a
                    href={demo}
                    className={styles['case-sidebar-link']}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span className={styles['case-sidebar-link-icon']}>
                      <Icon name="external" size={16} />
                    </span>
                    Live demo
                  </a>
                </li>
              ) : (
                <li>
                  <span
                    className={`${styles['case-sidebar-link']} ${styles['is-disabled']}`}
                    aria-disabled="true"
                    title="Not deployed yet"
                  >
                    <span className={styles['case-sidebar-link-icon']}>
                      <Icon name="external" size={16} />
                    </span>
                    Live demo
                  </span>
                </li>
              )}
            </ul>
          </div>
        </div>
      </div>

      {/* =========================================================
               Next / Prev navigation
          ========================================================= */}
      <div className="container-site">
        <nav className={styles['case-nav']} aria-label="Case study navigation">
          <div className={styles['case-nav-item']}>
            {prev && (
              <a href={withBase(`work/${prev.id}/`)} className={`${styles['case-nav-link']} prev`}>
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
