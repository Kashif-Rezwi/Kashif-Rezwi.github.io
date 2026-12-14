import styles from './Hero.module.css';
import Image from 'next/image';
import HeroDotMatrix from '@/components/interactive/HeroDotMatrix';
import HeroRole from '@/components/ui/HeroRole';
import { contactLinks } from '@/data/contact';
import SocialRail from '@/components/ui/SocialRail';
import { resumeViewUrl, resumeDownloadUrl, withBase } from '@/lib/paths';

export default function Hero() {
  return (
    <section id="home" className={styles['hero-section']}>
      <HeroDotMatrix />
      <div className={`container-site ${styles['hero-inner']}`}>
        {/* Main Left Column: Vertical Social Rail + Text Content */}
        <div className={styles['hero-left-layout']}>
          {/* Vertical Social Links Rail */}
          <SocialRail label="Social and coding profiles" className={styles['hero-social-rail']} linkClassName={styles['hero-social-btn']} />

          {/* Identity text block */}
          <div className={`${styles['hero-content']} ${styles['hero-textshadow']}`}>
            {/* Name — single line */}
            <h1 className={`${styles['hero-name']} delay-100 animate-fade-up`}>Kashif Rezwi</h1>

            {/* ASCII role headline with an accessible text equivalent */}
            <HeroRole />

            {/* Direction — old deployed accent style restored */}
            <p className={`${styles['hero-direction']} delay-350 animate-fade-up`}>
              <span className="gradient-text">Frontend-focused</span> SaaS&nbsp;&amp; workflow engineering
            </p>

            {/* Bio */}
            <p className={`${styles['hero-bio']} delay-400 animate-fade-up`}>
              I build customer-facing products with React, Next.js, TypeScript, Node.js, and MongoDB. With 2+
              years of professional experience, I’ve contributed to CRM, email and WhatsApp campaigns,
              workflow and landing-page builders, analytics, and AI-assisted features—from product interfaces
              and APIs to production support.
            </p>

            {/* CTA row */}
            <div className={`${styles['hero-ctas']} delay-500 animate-fade-up`}>
              <a
                href={resumeViewUrl}
                className={`${styles['btn']} btn`}
                target="_blank"
                rel="noopener noreferrer"
                data-resume-link=""
                data-resume-download={resumeDownloadUrl}
                aria-label="Download resume (PDF, opens in a new tab)"
              >
                Resume (PDF) ↓
              </a>
              <a href={`mailto:${contactLinks.email}`} className="btn-outline">
                Email me
              </a>
            </div>
          </div>
        </div>

        {/* Portrait */}
        <div className={`${styles['hero-portrait']} delay-300 animate-fade-up`}>
          <div className={styles['portrait-wrapper']}>
            <Image
              src={withBase('generated/portrait.avif')}
              alt="Portrait of Kashif Rezwi"
              width={320}
              height={320}
              loading="eager"
              fetchPriority="high"
              className={styles['portrait-img']}
              style={{ color: 'inherit' }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
