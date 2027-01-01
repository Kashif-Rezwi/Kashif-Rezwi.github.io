import { pageMetadata } from '@/lib/metadata';
import ActionButton from '@/components/ui/ActionButton';
import styles from './page.module.css';
import { withBase, resumeViewUrl, resumeDownloadUrl } from '@/lib/paths';


export const metadata = pageMetadata(
  'resume/',
  'Resume · Kashif Rezwi',
  'Resume of Kashif Rezwi, Full Stack Developer (PDF).',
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
      <p className={styles.pdfHint}>Both buttons open the PDF in a new tab and start a download.</p>
      <div className={styles['resume-actions']}>
        <ActionButton
          href={resumeViewUrl}
          label="Open PDF"
          variant="primary"
          arrow="up-right"
          target="_blank"
          rel="noopener noreferrer"
          data-resume-link=""
          data-resume-download={resumeDownloadUrl}
          aria-label="Open PDF in a new tab and download"
        />
        <ActionButton
          href={resumeDownloadUrl}
          label="Download"
          variant="outline"
          arrow="down"
          target="_blank"
          rel="noopener noreferrer"
          data-resume-link={resumeViewUrl}
          data-resume-download={resumeDownloadUrl}
          aria-label="Download PDF and open the viewer"
        />
        <a href={withBase('')} className={`${styles['resume-back']} link-sweep`}>
          <span className="link-arrow" data-dir="left" aria-hidden="true">←</span>
          <span>Back home</span>
        </a>
      </div>
    </div>
  );
}
