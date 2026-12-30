import HeaderEnhancements from './HeaderEnhancements';
import styles from './Header.module.css';
import { base, withBase, resumeViewUrl, resumeDownloadUrl } from '@/lib/paths';
import ThemeControl from './ThemeControl';

const WORDMARK = 'Kashif Rezwi';

const sectionLinks = [
  ['home', 'Home'],
  ['about', 'About'],
  ['skills', 'Skills'],
  ['work', 'Projects'],
  ['contact', 'Contact'],
] as const;

function ResumeLink({ className, mobile = false }: { className: string; mobile?: boolean }) {
  return (
    <a
      href={resumeViewUrl}
      className={mobile ? `${className} ${styles.accent} link-rail` : `${className} ${styles.accent}`}
      target="_blank"
      rel="noopener noreferrer"
      data-resume-link=""
      data-resume-download={resumeDownloadUrl}
      aria-label="Resume (PDF, opens in a new tab)"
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

function NavigationItems({ className, mobile = false }: { className: string; mobile?: boolean }) {
  return (
    <>
      {sectionLinks.map(([id, label]) => (
        <li key={id}>
          <a
            href={withBase(`#${id}`)}
            className={mobile ? `${className} link-rail` : className}
            data-nav-section={id}
          >
            <span className={styles['nav-label']}>{label}</span>
          </a>
        </li>
      ))}
      {mobile && (
        <li>
          <ResumeLink className={className} mobile />
        </li>
      )}
    </>
  );
}

export default function Header() {
  return (
    <header id="site-header" className={`${styles['glass-role-utility']} glass-role-utility`}>
      <nav className={styles['primary-nav']} aria-label="Primary">
        <div className={styles['nav-brand']}>
          <a href={base} className={styles.logo} aria-label={`${WORDMARK} home`} data-cursor="magnetic">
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
          <NavigationItems className={styles['nav-link']} />
        </ul>
        <div className={styles['nav-tools']}>
          <ResumeLink className={styles['nav-link']} />
          <ThemeControl />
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
          <NavigationItems className={styles['mobile-nav-link']} mobile />
        </ul>
        <div className={styles['mobile-nav-theme']}>
          <ThemeControl idPrefix="menu-" />
        </div>
      </nav>
      <HeaderEnhancements />
    </header>
  );
}
