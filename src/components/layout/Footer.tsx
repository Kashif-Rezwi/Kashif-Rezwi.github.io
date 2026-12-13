import styles from './Footer.module.css';
import Icon from '@/components/icons/Icon';
import { resumeViewUrl, resumeDownloadUrl } from '@/lib/paths';

const year = new Date().getFullYear();
const repoUrl = 'https://github.com/Kashif-Rezwi/Kashif-Rezwi.github.io';
const socials = [
  { label: 'GitHub', href: 'https://github.com/Kashif-Rezwi', icon: 'github' as const },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/kashif-rezwi/', icon: 'linkedin' as const },
  { label: 'LeetCode', href: 'https://leetcode.com/u/Kashif-Rezwi/', icon: 'leetcode' as const },
  { label: 'dev.to', href: 'https://dev.to/kashifrezwi', icon: 'devto' as const },
  { label: 'Email', href: 'mailto:kashifrezwi850@gmail.com', icon: 'mail' as const },
  // External Drive href → the template below auto-adds target/rel. With JS,
  // the shared resume handler opens the Drive viewer in a new tab
  // AND downloads the PDF (data-resume-link / data-resume-download).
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
            <a href={repoUrl} className={`link-accent ${styles['footer-source']}`}>
              Source on GitHub
            </a>
          </p>
          <ul className={styles['footer-socials']} role="list">
            {socials.map((s) => (
              <li key={s.label}>
                <a
                  href={s.href}
                  className={styles['footer-social-link']}
                  target={s.href.startsWith('http') ? '_blank' : undefined}
                  rel={s.href.startsWith('http') ? 'noopener noreferrer' : undefined}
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
