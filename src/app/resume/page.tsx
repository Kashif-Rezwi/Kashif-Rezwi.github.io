import { pageMetadata } from '@/lib/metadata';
import styles from './page.module.css';
import { withBase, resumeViewUrl, resumeDownloadUrl } from '@/lib/paths';


export const metadata = pageMetadata(
  'resume/',
  'Resume · Kashif Rezwi',
  'Resume of Kashif Rezwi, Frontend-focused Full Stack Engineer (PDF).',
);

export default function ResumePage() {
  return (
    <div className={`${styles['resume-page']} container-site animate-fade-up`}>
      <p className="section-label">Resume</p>
      <h1 className={styles['resume-title']}>
        Kashif Rezwi · <span className="gradient-text">Resume</span>
      </h1>
      <p className={styles['resume-desc']}>
        Single source of truth for my experience, skills, and education. The experience section on the home
        page mirrors it.
      </p>
      <div className={styles['resume-actions']}>
        <a
          href={resumeViewUrl}
          target="_blank"
          rel="noopener noreferrer"
          data-resume-link=""
          data-resume-download={resumeDownloadUrl}
          aria-label="Open PDF in a new tab and download"
          className="btn"
        >
          Open PDF →
        </a>
        <a
          href={resumeDownloadUrl}
          target="_blank"
          rel="noopener noreferrer"
          data-resume-link={resumeViewUrl}
          data-resume-download={resumeDownloadUrl}
          aria-label="Download PDF and open the viewer"
          className="btn-outline"
        >
          Download
        </a>
        <a href={withBase('')} className={styles['resume-back']}>
          ← Back home
        </a>
      </div>
    </div>
  );
}
