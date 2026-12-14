import styles from './Now.module.css';
import Icon from '@/components/icons/Icon';
import SectionHeader from '@/components/ui/SectionHeader';
import GlassPanel from '@/components/ui/GlassPanel';
import { withBase } from '@/lib/paths';
import { contactLinks } from '@/data/contact';

export default function Now({ hasPerplexity }: { hasPerplexity: boolean }) {
  return (
    <section id="now" className={`section-block ${styles['now-bg']}`}>
      <div className="container-site">
        <SectionHeader label="Now" title="Current Focus" />

        <GlassPanel variant="card" className={`${styles['now-card']} reveal glass-role-surface`}>
          <p className={styles['now-card-label']}>
            I develop new capabilities by turning what I learn into complete working systems, then writing
            about the decisions that shaped how they work.
          </p>
          <div className={styles['now-list']}>
            <div className={styles['now-row']}>
              <div className={styles['now-row-head']}>
                <span className={styles['now-row-icon']}>
                  <Icon name="sparkles" size={15} strokeWidth={2} />
                </span>
                <h3 className={styles['now-row-title']}>Building</h3>
              </div>
              <p className={styles['now-row-desc']}>
                I’m working on Perplexity Clone, an AI research app built with Next.js, NestJS, and
                PostgreSQL. It searches the web, streams answers with linked citations, and rewrites
                follow-up questions using prior chat context, backed by 182 tests.{' '}
                {hasPerplexity && (
                  <a href={withBase('work/perplexity/')} className="link-accent">
                    Read the case study →
                  </a>
                )}
              </p>
            </div>
            <div className={styles['now-row']}>
              <div className={styles['now-row-head']}>
                <span className={styles['now-row-icon']}>
                  <Icon name="writing" size={15} strokeWidth={2} />
                </span>
                <h3 className={styles['now-row-title']}>Shipping</h3>
              </div>
              <p className={styles['now-row-desc']}>
                I packaged the glowing character displays from this site into{' '}
                <a
                  href={contactLinks.npmPackage}
                  className="link-accent"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  nanodes
                </a>
                , a small npm library anyone can drop into a project. It turns text and filled SVG shapes
                into animated character displays with server-rendered text and zero runtime dependencies.{' '}
                <span className={styles['now-row-meta']}>· npm · v0.1.3 · MIT</span>
              </p>
            </div>
            <div className={styles['now-row']}>
              <div className={styles['now-row-head']}>
                <span className={styles['now-row-icon']}>
                  <Icon name="learning" size={15} strokeWidth={2} />
                </span>
                <h3 className={styles['now-row-title']}>Exploring</h3>
              </div>
              <p className={styles['now-row-desc']}>
                I use coding agents and frontier AI models in my daily workflow across design, coding, and
                debugging. Testing different tools hands-on helps me see where AI genuinely speeds things
                up and where my own engineering judgment still makes the difference.
              </p>
            </div>
          </div>
        </GlassPanel>
      </div>
    </section>
  );
}
