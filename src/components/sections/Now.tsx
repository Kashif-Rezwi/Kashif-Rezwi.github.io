import styles from './Now.module.css';
/**
 * R5-6 section partition: Now / Current Focus (was "AI journey").
 * Renamed and restructured: section now answers "What are you doing right
 * now?" rather than summarising the completed project grid.
 * Style refinement: full-container-width card, icons inline with their
 * category labels (About pillar-header recipe), accent mono label hierarchy.
 * Content untouched.
 */
import Icon from '@/components/icons/Icon';
import SectionHeader from '@/components/ui/SectionHeader';
import GlassPanel from '@/components/ui/GlassPanel';
import { withBase } from '@/lib/paths';

interface Props {
  links: {
    npmPackage: string;
  };
}

export default function Now(props: Props) {
  const { links } = props;

  return (
    <section id="now" className={`section-block ${styles['now-bg']}`}>
      <div className="container-site">
        <SectionHeader label="Now" title="Current Focus" />

        <GlassPanel variant="card" class={`${styles['now-card']} reveal glass-role-surface`}>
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
                <h4 className={styles['now-row-title']}>Building</h4>
              </div>
              <p className={styles['now-row-desc']}>
                An agent-governed lesson pipeline that turns raw technical course material into rigorously
                evaluated, interactive HTML lessons — enforced by versioned prompt contracts, append-only
                evidence records, and a six-audit adversarial gate before anything releases.{' '}
                <a href={withBase('work/interactive-lessons/')} className="link-accent">
                  Read the case study →
                </a>
              </p>
            </div>
            <div className={styles['now-row']}>
              <div className={styles['now-row-head']}>
                <span className={styles['now-row-icon']}>
                  <Icon name="writing" size={15} strokeWidth={2} />
                </span>
                <h4 className={styles['now-row-title']}>Shipping</h4>
              </div>
              <p className={styles['now-row-desc']}>
                I’m turning recurring engineering problems into small, reusable tools and shipping them for
                others to use — most recently{' '}
                <a href={links.npmPackage} className="link-accent" target="_blank" rel="noopener noreferrer">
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
                <h4 className={styles['now-row-title']}>EXPLORING</h4>
              </div>
              <p className={styles['now-row-desc']}>
                I'm continuously deepening my AI and software-engineering practice by using frontier models,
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
