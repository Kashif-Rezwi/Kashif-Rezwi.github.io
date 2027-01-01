import HeaderEnhancements from './HeaderEnhancements';
import styles from './Header.module.css';
import { base, withBase, resumeViewUrl, resumeDownloadUrl } from '@/lib/paths';
import ThemeControl from './ThemeControl';

const WORDMARK = 'Kashif Rezwi';

const sectionLinks = [
  ['about', 'About'],
  ['skills', 'Skills'],
  ['work', 'Projects'],
  ['experience', 'Experience'],
  ['contact', 'Contact'],
] as const;

function ResumeLink({ mobile = false }: { mobile?: boolean }) {
  return (
    <a
      href={resumeViewUrl}
      className={mobile ? `${styles['mobile-nav-link']} ${styles.accent} link-rail` : `${styles['nav-link']} ${styles.accent}`}
      target="_blank"
      rel="noopener noreferrer"
      data-resume-link=""
      data-resume-download={resumeDownloadUrl}
      aria-label="Resume (opens PDF in a new tab and downloads it)"
    >
      <span>Resume</span>
      {!mobile && (
        <svg
          className={styles['resume-arrow']}
          width="12"
          height="12"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M4.5 11.5 11.5 4.5M5 4.5h6.5V11" />
        </svg>
      )}
    </a>
  );
}

function NavigationItems({ mobile = false }: { mobile?: boolean }) {
  const className = mobile ? `${styles['mobile-nav-link']} link-rail` : styles['nav-link'];
  return (
    <>
      {sectionLinks.map(([id, label]) => (
        <li key={id}>
          <a
            href={withBase(`#${id}`)}
            className={className}
            data-nav-section={id}
          >
            <span className={styles['nav-label']}>{label}</span>
          </a>
        </li>
      ))}
      {mobile && (
        <li>
          <ResumeLink mobile />
        </li>
      )}
    </>
  );
}

function MotionToggle() {
  return (
    <button type="button" data-motion-toggle="" aria-pressed="false" aria-label="Pause automatic motion"
      title="Pause automatic motion" className={styles.motion}>
      <span>Motion</span>
      <span className={styles['motion-state']} aria-hidden="true">
        <span className={styles['motion-auto']}>Auto</span>
        <span className={styles['motion-paused']}>Paused</span>
      </span>
    </button>
  );
}

export default function Header() {
  return (
    <header id="site-header" className={`${styles['glass-role-utility']} glass-role-utility`}>
      <a className={styles['skip-link']} href="#main">Skip to content</a>
      <nav className={styles['primary-nav']} aria-label="Primary">
        <div className={styles['nav-brand']}>
          <a href={base} className={styles.logo} aria-label={`${WORDMARK} home`} data-nav-section="home" data-cursor="magnetic">
            <span
              data-cursor-visual=""
              data-wordmark={WORDMARK}
              className={styles['logo-visual']}
            >
              {WORDMARK}
            </span>
          </a>
        </div>
        <ul className={styles['nav-links']} role="list">
          <NavigationItems />
        </ul>
        <div className={styles['nav-tools']}>
          <ResumeLink />
          <ThemeControl />
          <MotionToggle />
        </div>
        <button
          type="button"
          id="mobile-menu-btn"
          className={styles['mobile-menu-btn']}
          aria-label="Open menu"
          aria-expanded="false"
          aria-controls="mobile-nav"
        >
          <span className={styles['hamburger-line']} />
          <span className={styles['hamburger-line']} />
          <span className={styles['hamburger-line']} />
        </button>
      </nav>

      <nav id="mobile-nav" className={styles['mobile-nav']} aria-label="Mobile" inert>
        <ul role="list">
          <NavigationItems mobile />
        </ul>
        <div className={styles['mobile-nav-theme']}>
          <ThemeControl idPrefix="menu-" />
          <MotionToggle />
        </div>
      </nav>
      <HeaderEnhancements />
    </header>
  );
}
