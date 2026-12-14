import styles from './not-found.module.css';
import { withBase } from '@/lib/paths';

export default function NotFound() {
  return (
    <div className={`${styles['not-found-page']} container-site`}>
      <title>404 · Page not found · Kashif Rezwi</title>
      <div className={`${styles['not-found-inner']} animate-fade-up`}>
        <p className={`${styles['not-found-code']} section-label`}>404</p>
        <h1 className={styles['not-found-title']}>
          Page <span className="gradient-text">not found</span>
        </h1>
        <p className={styles['not-found-desc']}>
          That URL doesn&apos;t exist. Head back home or check the selected work.
        </p>
        <div className={styles['not-found-actions']}>
          <a href={withBase('')} className="btn">
            ← Back home
          </a>
          <a href={withBase('#work')} className="btn-outline">
            View work
          </a>
        </div>
      </div>
    </div>
  );
}
