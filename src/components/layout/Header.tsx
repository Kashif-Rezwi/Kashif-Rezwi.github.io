import HeaderEnhancements from './HeaderEnhancements';
import styles from './Header.module.css';
import { base, withBase, resumeViewUrl, resumeDownloadUrl } from '@/lib/paths';
import ThemeControl from './ThemeControl';

const sectionLinks = [
  ['home', 'Home'],
  ['about', 'About'],
  ['skills', 'Skills'],
  ['work', 'Projects'],
  ['contact', 'Contact'],
] as const;

function NavigationItems({ className }: { className: string }) {
  return (
    <>
      {sectionLinks.map(([id, label]) => (
        <li key={id}>
          <a href={withBase(`#${id}`)} className={className} data-nav-section={id}>{label}</a>
        </li>
      ))}
      <li>
        <a
          href={resumeViewUrl}
          className={`${className} ${styles.accent}`}
          target="_blank"
          rel="noopener noreferrer"
          data-resume-link=""
          data-resume-download={resumeDownloadUrl}
          aria-label="Resume (PDF, opens in a new tab)"
        >
          Resume
        </a>
      </li>
    </>
  );
}

export default function Header() {
  return (
    <header id="site-header" className={`${styles['glass-role-utility']} glass-role-utility`}>
      <nav className={styles['primary-nav']} aria-label="Primary">
        <a href={base} className={styles.logo} aria-label="Kashif Rezwi home" data-cursor="magnetic">
          <span data-cursor-visual="" className="inline-block">Kashif Rezwi</span>
        </a>
        <ul className={styles['nav-links']} role="list">
          <NavigationItems className={styles['nav-link']} />
        </ul>
        <div className={styles['nav-tools']}>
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
          <NavigationItems className={styles['mobile-nav-link']} />
        </ul>
        <div className={styles['mobile-nav-theme']}>
          <ThemeControl idPrefix="menu-" />
        </div>
      </nav>
      <HeaderEnhancements />
    </header>
  );
}
