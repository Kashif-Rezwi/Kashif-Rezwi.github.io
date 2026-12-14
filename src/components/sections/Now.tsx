import styles from './Now.module.css';
import Icon from '@/components/icons/Icon';
import SectionHeader from '@/components/ui/SectionHeader';
import GlassPanel from '@/components/ui/GlassPanel';
import { withBase } from '@/lib/paths';

import { contactLinks } from '@/data/contact';

export default function Now({ hasLessons }: { hasLessons: boolean }) {
  return (
    <section id="now" className={`section-block ${styles['now-bg']}`}>
      <div className="container-site">
        <SectionHeader label="Now" title="Current Focus" />

        <GlassPanel variant="card" className={`${styles['now-card']} reveal glass-role-surface`}>
          <p className={styles['now-card-label']}>
            I develop new capabilities by turning what I learn into complete working systems — then writing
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
                An agent-governed lesson pipeline that turns raw technical course material into rigorously
                evaluated, interactive HTML lessons — enforced by versioned prompt contracts, append-only
                evidence records, and a six-audit adversarial gate before anything releases.{' '}
                {hasLessons && (
                  <a href={withBase('work/interactive-lessons/')} className="link-accent">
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
                I’m turning recurring engineering problems into small, reusable tools and shipping them for
                others to use — most recently{' '}
                <a href={contactLinks.npmPackage} className="link-accent" target="_blank" rel="noopener noreferrer">
                  server-active-indicator
                </a>
                , built to solve a UX problem I kept encountering across my own free-tier projects. It ships
                with a 5-state lifecycle, adaptive backoff, a React adapter, and zero runtime dependencies.
                <span className={styles['now-row-meta']}>· npm · v0.3.2 · MIT</span>
              </p>
            </div>
            <div className={styles['now-row']}>
              <div className={styles['now-row-head']}>
                <span className={styles['now-row-icon']}>
                  <Icon name="learning" size={15} strokeWidth={2} />
                </span>
                <h3 className={styles['now-row-title']}>EXPLORING</h3>
              </div>
              <p className={styles['now-row-desc']}>
                I&apos;m continuously deepening my AI and software-engineering practice by using frontier models,
                coding agents, and AI-assisted development tools in my day-to-day workflow — from
                brainstorming and system design to implementation, debugging, and iteration. I experiment with
                different models and approaches, learning where they add real value and where careful
                engineering judgment still matters.
              </p>
            </div>
          </div>
        </GlassPanel>
      </div>
    </section>
  );
}
