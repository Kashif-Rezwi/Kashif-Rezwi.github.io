import HeaderEnhancements from './HeaderEnhancements';
import styles from './Header.module.css';
import { base, withBase, resumeViewUrl, resumeDownloadUrl } from '@/lib/paths';
import ThemeControl from '@/components/layout/ThemeControl';

// Required nav order: Home · About · Skills · Projects · Contact · Resume.
// This single array drives BOTH the desktop list and the mobile drawer, and the
// home page renders sections in this same order (monotonic scrolling).
// "Projects" points at the existing #work section id (kept so the case-study
// "← Work" breadcrumb and the Now section's "See the work →" link keep
// working); the Resume entry carries a `resume` flag — with JS, the global
// resume handler opens the Drive viewer in a new tab AND downloads
// the PDF; without JS it opens the Drive viewer in a new tab.
const links = [
  { href: withBase('#home'), label: 'Home', section: 'home', resume: false, downloadHref: undefined },
  { href: withBase('#about'), label: 'About', section: 'about', resume: false, downloadHref: undefined },
  { href: withBase('#skills'), label: 'Skills', section: 'skills', resume: false, downloadHref: undefined },
  { href: withBase('#work'), label: 'Projects', section: 'work', resume: false, downloadHref: undefined },
  {
    href: withBase('#contact'),
    label: 'Contact',
    section: 'contact',
    resume: false,
    downloadHref: undefined,
  },
  { href: resumeViewUrl, label: 'Resume', section: undefined, resume: true, downloadHref: resumeDownloadUrl },
];

export default function Header() {
  return (
    <>
      <header id="site-header" className={`${styles['glass-role-utility']} glass-role-utility`}>
        <nav className={styles['primary-nav']} aria-label="Primary">
          <a href={base} className={styles['logo']} aria-label="Kashif Rezwi home">
            Kashif Rezwi
          </a>

          {/* Desktop nav links */}
          <ul className={styles['nav-links']} role="list">
            {links.map((link) => (
              <li key={link.label}>
                <a
                  href={link.href}
                  className={[styles['nav-link'], link.resume && styles.accent].filter(Boolean).join(' ')}
                  data-resume-link={link.resume ? '' : undefined}
                  data-resume-download={link.resume ? link.downloadHref : undefined}
                  target={link.resume ? '_blank' : undefined}
                  rel={link.resume ? 'noopener noreferrer' : undefined}
                  data-nav-section={link.section}
                  aria-label={link.resume ? 'Resume (PDF, opens in new tab & downloads)' : undefined}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>

          <div className={styles['nav-tools']}>
            <ThemeControl />
          </div>
          <button
            id="mobile-menu-btn"
            className={styles['mobile-menu-btn']}
            aria-label="Open menu"
            aria-expanded="false"
            aria-controls="mobile-nav"
          >
            <span className={styles['hamburger-line']}></span>
            <span className={styles['hamburger-line']}></span>
            <span className={styles['hamburger-line']}></span>
          </button>
        </nav>

        {/* Mobile nav drawer — `inert` when closed so links are not focusable/tab-reachable */}
        <div id="mobile-nav" className={styles['mobile-nav']} inert>
          <ul role="list">
            {links.map((link) => (
              <li key={link.label}>
                <a
                  href={link.href}
                  className={[styles['mobile-nav-link'], link.resume && styles.accent]
                    .filter(Boolean)
                    .join(' ')}
                  data-resume-link={link.resume ? '' : undefined}
                  data-resume-download={link.resume ? link.downloadHref : undefined}
                  target={link.resume ? '_blank' : undefined}
                  rel={link.resume ? 'noopener noreferrer' : undefined}
                  data-nav-section={link.section}
                  aria-label={link.resume ? 'Resume (PDF, opens in new tab & downloads)' : undefined}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
          <div className={styles['mobile-nav-theme']}>
            <ThemeControl idPrefix="menu-" />
          </div>
        </div>
      </header>
      <HeaderEnhancements />
    </>
  );
}
