import styles from './Hero.module.css';
/**
 * R5-6 section partition: Home hero (was part of index.astro).
 * Updated to place social profiles in a dedicated vertical rail on the left of text content.
 * Role line: static ASCII headline; the existing typographic identity is retained.
 */
import Image from 'next/image';
import HeroDotMatrix from '@/components/interactive/HeroDotMatrix';
import HeroRoleCycler from '@/components/ui/HeroRoleCycler';
import Icon from '@/components/icons/Icon';
import { resumeViewUrl, resumeDownloadUrl, withBase } from '@/lib/paths';

interface Props {
  email: string;
  github: string;
  linkedin: string;
  leetcode?: string;
  devto: string;
}

export default function Hero(props: Props) {
  const { email, github, linkedin, leetcode, devto } = props;

  return (
    <section id="home" className={styles['hero-section']}>
      <HeroDotMatrix />
      <div className={`container-site ${styles['hero-inner']}`}>
        {/* Main Left Column: Vertical Social Rail + Text Content */}
        <div className={styles['hero-left-layout']}>
          {/* Vertical Social Links Rail */}
          <nav
            className={`${styles['hero-social-rail']} delay-200 animate-fade-up`}
            aria-label="Social and coding profiles"
          >
            <a
              href={github}
              className={styles['hero-social-btn']}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub profile"
              title="GitHub"
            >
              <Icon name="github" size={24} strokeWidth={2.2} />
            </a>
            <a
              href={linkedin}
              className={styles['hero-social-btn']}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn profile"
              title="LinkedIn"
            >
              <Icon name="linkedin" size={30} strokeWidth={2.2} />
            </a>
            {leetcode && (
              <a
                href={leetcode}
                className={styles['hero-social-btn']}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LeetCode profile"
                title="LeetCode"
              >
                <Icon name="leetcode" size={24} strokeWidth={2.2} />
              </a>
            )}
            <a
              href={devto}
              className={styles['hero-social-btn']}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="dev.to blog"
              title="dev.to"
            >
              <Icon name="devto" size={24} strokeWidth={2.2} />
            </a>
          </nav>

          {/* Identity text block */}
          <div className={`${styles['hero-content']} hero-content ${styles['hero-textshadow']}`}>
            {/* Name — single line */}
            <h1 className={`${styles['hero-name']} delay-100 animate-fade-up`}>Kashif Rezwi</h1>

            {/* ASCII role headline with an accessible text equivalent */}
            <HeroRoleCycler />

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
              <a href={`mailto:${email}`} className="btn-outline">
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
