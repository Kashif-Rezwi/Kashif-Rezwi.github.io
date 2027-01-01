import styles from './Footer.module.css';
import { contactLinks } from '@/data/contact';
import Icon from '@/components/icons/Icon';
import { resumeViewUrl, resumeDownloadUrl } from '@/lib/paths';

const year = new Date().getFullYear();
const repoUrl = 'https://github.com/Kashif-Rezwi/Kashif-Rezwi.github.io';
const socials = [
  { label: 'GitHub', href: contactLinks.github, icon: 'github' as const },
  { label: 'LinkedIn', href: contactLinks.linkedin, icon: 'linkedin' as const },
  { label: 'LeetCode', href: contactLinks.leetcode, icon: 'leetcode' as const },
  { label: 'dev.to', href: contactLinks.devto, icon: 'devto' as const },
  { label: 'Email', href: `mailto:${contactLinks.email}`, icon: 'mail' as const },
  { label: 'Resume', href: resumeViewUrl, icon: 'resume' as const, downloadHref: resumeDownloadUrl },
];

export default function Footer() {
  return (
    <footer className={styles['footer']}>
      <div className={`${styles['footer-inner']} container-site`}>
        <div className={styles['footer-bottom']}>
          <p className={styles['footer-copy']}>
            © {year} Kashif Rezwi
            <span className={styles['footer-sep']}>·</span>
            <a
              href={repoUrl}
              className={`link-retract ${styles['footer-source']}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Source on GitHub
            </a>
          </p>
          <ul className={styles['footer-socials']} role="list">
            {socials.map((s) => (
              <li key={s.label}>
                <a
                  href={s.href}
                  className={`${styles['footer-social-link']} link-sweep`}
                  target={s.href.startsWith('http') ? '_blank' : undefined}
                  rel={s.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                  aria-label={'downloadHref' in s ? 'Resume (opens PDF in a new tab and downloads it)' : undefined}
                  data-resume-link={'downloadHref' in s ? '' : undefined}
                  data-resume-download={'downloadHref' in s ? s.downloadHref : undefined}
                >
                  <span className={styles['footer-icon']}>
                    <Icon name={s.icon} size={s.icon === 'linkedin' ? 20 : 14} />
                  </span>
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
