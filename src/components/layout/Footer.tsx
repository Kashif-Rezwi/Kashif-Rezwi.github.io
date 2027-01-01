import styles from './Footer.module.css';
import SocialRail from '@/components/ui/SocialRail';

const repoUrl = 'https://github.com/Kashif-Rezwi/Kashif-Rezwi.github.io';

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`${styles['footer-inner']} container-site`}>
        <div className={styles['footer-bottom']}>
          <p className={styles['footer-copy']}>
            Designed and built by Kashif
            <a
              href={repoUrl}
              className={`link-retract ${styles['footer-source']}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Source <span aria-hidden="true">↗</span>
            </a>
          </p>
          <SocialRail
            label="Social profiles"
            className={styles.profiles}
            linkClassName={styles.profile}
          />
        </div>
      </div>
    </footer>
  );
}
