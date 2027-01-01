import styles from './Hero.module.css';
import Image from 'next/image';
import HeroDotMatrix from '@/components/interactive/HeroDotMatrix';
import PortraitBlob from '@/components/interactive/PortraitBlob';
import ActionButton from '@/components/ui/ActionButton';
import HeroRole from '@/components/ui/HeroRole';
import { contactLinks } from '@/data/contact';
import SocialRail from '@/components/ui/SocialRail';
import { resumeViewUrl, resumeDownloadUrl, withBase } from '@/lib/paths';
import { portraitScanImage } from '@/lib/work-images';

export default function Hero() {
  const portraitScan = portraitScanImage();
  return (
    <section id="home" className={styles['hero-section']}>
      <HeroDotMatrix />
      <div className={`container-site ${styles['hero-inner']}`}>
        <div className={styles['hero-left-layout']}>
          <div className={`${styles['hero-content']} ${styles['hero-textshadow']}`}>
            <h1 className={styles['hero-name']}>Kashif Rezwi</h1>

            <HeroRole />

            <p className={styles['hero-bio']}>
              I love turning a rough idea into a product people can use. I’m strongest on the frontend,
              where I get to figure out what belongs on the screen and what the next click should do.
            </p>

            <div className={styles['hero-ctas']}>
              <ActionButton
                href={resumeViewUrl}
                label="Resume (PDF)"
                variant="pill"
                arrow="down"
                target="_blank"
                rel="noopener noreferrer"
                data-resume-link=""
                data-resume-download={resumeDownloadUrl}
                aria-label="Resume (PDF) – opens in a new tab and downloads"
              />
              <a
                href={`mailto:${contactLinks.email}`}
                className={`${styles['hero-email-link']} link-sweep`}
              >
                <span>Email me</span>
                <svg
                  className="link-arrow"
                  data-dir="up-right"
                  width="13"
                  height="13"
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
              </a>
            </div>
          </div>
          <SocialRail label="Social and coding profiles" className={styles['hero-social-rail']} linkClassName={styles['hero-social-btn']} />
        </div>

        <div className={styles['hero-portrait']}>
          <PortraitBlob className={styles['portrait-wrapper']} scanSrc={portraitScan?.src}>
            <Image
              src={withBase('generated/portrait.avif')}
              alt="Portrait of Kashif Rezwi"
              width={480}
              height={640}
              loading="eager"
              fetchPriority="high"
              className={styles['portrait-img']}
              style={{ color: 'inherit' }}
            />
          </PortraitBlob>
        </div>
      </div>
    </section>
  );
}
