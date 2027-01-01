import styles from './page.module.css';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ActionButton from '@/components/ui/ActionButton';
import { getPublishedEntry, getPublishedWork } from '@/lib/content/collections';
import Markdown, { MarkdownIndex } from '@/lib/content/Markdown';
import { pageMetadata } from '@/lib/metadata';
import { workImage } from '@/lib/work-images';
import StaticImage from '@/components/ui/StaticImage';
import TechnologyItem from '@/components/ui/TechnologyItem';
import ProjectAction from '@/components/work/ProjectAction';
import ArchitectureScroll from '@/components/work/ArchitectureScroll';
import Icon from '@/components/icons/Icon';
import { withBase } from '@/lib/paths';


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
  // Size the inline preview to the reading column and keep the full image link.
  const covers = cover ? workImage(cover) : [];
  const fullCover = covers.at(-1);

  return (
    <article className={styles['case-study']} data-case-study="">
      <header className={styles['case-hero']}>
        <div className="container-site">
          <div className={styles['case-hero-inner']}>
            <div className={styles['case-hero-meta']}>
              <a href={withBase('/#work')} className={`${styles['case-back']} link-sweep`}>
                <span className="link-arrow" data-dir="left" aria-hidden="true">←</span>
                <span>Projects</span>
              </a>
              <span className={styles['case-sep']} aria-hidden="true">
                ·
              </span>
              <span className="section-label">{roleLabel}</span>
            </div>

            <h1 className={styles['case-title']}>{title}</h1>

            <p className={styles['case-period']}>
              {period}
              <span className={styles['case-status-badge']}>{status}</span>
            </p>

            <p className={styles['case-summary']}>{summary}</p>

            <div className={styles['case-links']}>
              <ActionButton
                href={repo}
                label="View repo"
                variant={demo ? 'outline' : 'primary'}
                arrow="up-right"
                target="_blank"
                rel="noopener noreferrer"
              />
              {demo ? (
                <ActionButton
                  href={demo}
                  label="Live demo"
                  variant="primary"
                  arrow="up-right"
                  target="_blank"
                  rel="noopener noreferrer"
                />
              ) : (
                <span className={styles['is-disabled']}>No live demo</span>
              )}
            </div>
          </div>
        </div>
      </header>

      {fullCover ? (
        <div className="container-site">
          <figure className={styles['case-cover']}>
            <StaticImage
              sources={covers}
              sizes="(min-width: 1152px) 1104px, 100vw"
              data-wordmark-surface="dark"
              alt={`${title} project screenshot`}
              loading="eager"
              className={styles['case-cover-img']}
            />
            <figcaption className={styles['case-image-caption']}>
              <a href={fullCover.src} target="_blank" rel="noopener noreferrer" className="link-retract">
                Open screenshot <Icon name="external" size={14} />
              </a>
            </figcaption>
          </figure>
        </div>
      ) : coverAscii ? (
        <div className="container-site">
          <figure
            className={`${styles['case-cover']} ${styles['case-cover--ascii']}`}
            aria-labelledby="architecture-caption"
          >
            <figcaption id="architecture-caption" className={styles['ascii-caption']}>
              <span>Architecture diagram</span>
              <span className={styles['ascii-scroll-hint']}>Scroll horizontally to explore →</span>
              <span className="sr-only">The case study describes the workflow below.</span>
            </figcaption>
            <ArchitectureScroll className={styles['ascii-canvas']}>
              <pre className={styles['ascii-art']}>
                <code>{coverAscii}</code>
              </pre>
            </ArchitectureScroll>
          </figure>
        </div>
      ) : null}

      <div className="container-site">
        <nav className={styles['case-index']} aria-label="On this page">
          <h2 className={styles['case-sidebar-label']}>On this page</h2>
          <ul>
            <MarkdownIndex>{entry.content}</MarkdownIndex>
          </ul>
        </nav>
      </div>

      <div className={`container-site ${styles['case-body']}`}>
        <div className={styles['case-content']}>
          <div className="markdown">
            <Markdown>{entry.content}</Markdown>
          </div>
        </div>

        <div className={styles['case-sidebar']} role="region" aria-label="Project details">
          <div className={styles['case-sidebar-card']}>
            <h2 id="tech-stack" className={styles['case-sidebar-label']}>Tech stack</h2>
            <ul className={styles['case-sidebar-tech']} role="list" aria-labelledby="tech-stack">
              {tech.map(name => <TechnologyItem key={name} name={name} tag />)}
            </ul>
          </div>

          <div className={styles['case-sidebar-card']}>
            <h2 className={styles['case-sidebar-label']}>Links</h2>
            <ul className={styles['case-sidebar-links']}>
              <li>
                <a
                  href={repo}
                  className={`${styles['case-sidebar-link']} link-rail`}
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
                  enabledClass={`${styles['case-sidebar-link']} link-rail`}
                  disabledClass={styles['is-disabled']}
                  disabledLabel="No live demo"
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
              <a href={withBase(`work/${prev.id}/`)} className={styles['case-nav-link']} data-cursor="wrap">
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
                data-cursor="wrap"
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
