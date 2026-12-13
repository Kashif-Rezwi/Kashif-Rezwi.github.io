import styles from './About.module.css';
/**
 * About — Engineering background, core product pillars & career context (nav stop #2).
 *
 * Grounded in verified evidence from evidence-ledger.md and positioning.md.
 * Features:
 * 1. Primary Full-Stack Product Engineering narrative
 * 2. 3 Core Engineering Pillars (Product UI, APIs & Data, Personal AI & Tooling)
 * 3. Career Ledger & Quick Facts Strip
 * 4. Interactive Resume Download & Navigation Gateways
 *
 * Vertical alignment and spacing tuned for balanced, unclipped viewport presentation.
 * Icons are clean and consistent without bounding box/backgrounds.
 */
import SectionHeader from '@/components/ui/SectionHeader';
import { resumeViewUrl, resumeDownloadUrl } from '@/lib/paths';

interface Props {
  links?: {
    email?: string;
    github?: string;
    linkedin?: string;
    devto?: string;
  };
}

export default function About(props: Props) {
  const { links = {} } = props;

  return (
    <section id="about" className={`section-block ${styles['about-bg']}`}>
      <div className="container-site">
        <SectionHeader label="About" title="Engineering background & product focus" />

        <div className={styles['about-layout']}>
          {/* 1. Primary Narrative Card */}
          <article className={`${styles['about-card']} ${styles['narrative-card']} reveal`}>
            <div className={styles['card-header-bar']}>
              <svg
                className={styles['header-icon']}
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
              <h3 className={styles['card-overline']}>Professional Background</h3>
            </div>

            <div className={styles['narrative-content']}>
              <p className={styles['about-lead']}>
                My strongest work connects React and TypeScript interfaces with APIs, backend processing, and
                data models for CRM, campaign, and workflow automation features.
              </p>
              <p className={styles['about-body']}>
                At Brand Exponents, I helped build <strong>Swipe One</strong> from scratch as part of a
                product team and delivered features across Swipe One and <strong>Swipe Pages</strong>. I
                worked with product, design, and engineering from requirements and Figma implementation
                through release and production support.
              </p>
              <p className={styles['about-body']}>
                My <strong>personal AI applications and developer tools</strong> extend that work into
                streaming interfaces, asynchronous processing, and reusable tooling: streamed code-review
                feedback, cited answers, and a published TypeScript library for backend cold-start status.
              </p>
            </div>
          </article>

          {/* 2. Core Pillars Bento Grid (3 Cards) */}
          <div className={styles['pillars-grid']}>
            {/* Pillar 1: Product & Workflow UI */}
            <article className={`${styles['about-card']} ${styles['pillar-card']} reveal delay-100`}>
              <div className={styles['pillar-header']}>
                <svg
                  className={styles['pillar-icon']}
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <path d="M3 9h18" />
                  <path d="M9 21V9" />
                </svg>
                <h3 className={styles['pillar-title']}>Product UI &amp; Workflows</h3>
              </div>
              <p className={styles['pillar-desc']}>
                React and TypeScript interfaces for CRM, campaigns, template discovery, and guided workflow
                creation, connecting reusable components with APIs and application state.
              </p>
              <div className={styles['pillar-tags']}>
                <span className={`${styles['tech-tag']} tech-tag`}>React</span>
                <span className={`${styles['tech-tag']} tech-tag`}>TypeScript</span>
                <span className={`${styles['tech-tag']} tech-tag`}>React Query</span>
              </div>
            </article>

            {/* Pillar 2: APIs, Data & Integrations */}
            <article className={`${styles['about-card']} ${styles['pillar-card']} reveal delay-200`}>
              <div className={styles['pillar-header']}>
                <svg
                  className={styles['pillar-icon']}
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="2" y="2" width="20" height="8" rx="2" />
                  <rect x="2" y="14" width="20" height="8" rx="2" />
                  <line x1="6" y1="6" x2="6.01" y2="6" />
                  <line x1="6" y1="18" x2="6.01" y2="18" />
                  <path d="M18 10v4" />
                </svg>
                <h3 className={styles['pillar-title']}>APIs, Data &amp; Integrations</h3>
              </div>
              <p className={styles['pillar-desc']}>
                Node.js APIs and database models for workflow analytics and MongoDB workflow templates, plus
                shared configuration and field mapping across third-party integrations.
              </p>
              <div className={styles['pillar-tags']}>
                <span className={`${styles['tech-tag']} tech-tag`}>Node.js</span>
                <span className={`${styles['tech-tag']} tech-tag`}>REST APIs</span>
                <span className={`${styles['tech-tag']} tech-tag`}>MongoDB</span>
              </div>
            </article>

            {/* Pillar 3: Practical AI & DevTools */}
            <article className={`${styles['about-card']} ${styles['pillar-card']} reveal delay-300`}>
              <div className={styles['pillar-header']}>
                <svg
                  className={styles['pillar-icon']}
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m12 3 1.2 4.8L18 9l-4.8 1.2L12 15l-1.2-4.8L6 9l4.8-1.2Z" />
                  <path d="m19 15 .6 2.4L22 18l-2.4.6L19 21l-.6-2.4L16 18l2.4-.6Z" />
                </svg>
                <h3 className={styles['pillar-title']}>AI Applications &amp; DevTools</h3>
              </div>
              <p className={styles['pillar-desc']}>
                Personal applications for streamed code-review feedback and cited answers, plus a published
                TypeScript library and React adapter that report backend cold starts.
              </p>
              <div className={styles['pillar-tags']}>
                <span className={`${styles['tech-tag']} tech-tag`}>Code Review Agent</span>
                <span className={`${styles['tech-tag']} tech-tag`}>Perplexity Clone</span>
                <span className={`${styles['tech-tag']} tech-tag`}>server-active-indicator</span>
              </div>
            </article>
          </div>

          {/* 3. Career Ledger & Quick Facts Strip */}
          <article className={`${styles['about-card']} ${styles['ledger-card']} reveal delay-400`}>
            <div className={styles['facts-grid']}>
              <div className={styles['fact-item']}>
                <span className={styles['fact-label']}>
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect width="20" height="14" x="2" y="7" rx="2" />
                    <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
                  </svg>
                  Experience
                </span>
                <span className={styles['fact-value']}>2+ Years Professional Experience</span>
              </div>
              <div className={styles['fact-item']}>
                <span className={styles['fact-label']}>
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m12 2 10 5-10 5L2 7z" />
                    <path d="m2 17 10 5 10-5" />
                    <path d="m2 12 10 5 10-5" />
                  </svg>
                  Specialization
                </span>
                <span className={styles['fact-value']}>Product UI, Workflows &amp; Full-Stack Delivery</span>
              </div>
              <div className={styles['fact-item']}>
                <span className={styles['fact-label']}>
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                    <path d="M6 12v5c3 3 9 3 12 0v-5" />
                  </svg>
                  Education
                </span>
                <span className={styles['fact-value']}>BCA (Amity) · Masai School</span>
              </div>
              <div className={styles['fact-item']}>
                <span className={styles['fact-label']}>
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                  Location / Status
                </span>
                <span className={styles['fact-value']}>Kolkata, West Bengal, India · Open to Roles</span>
              </div>
            </div>

            <div className={styles['about-footer-row']}>
              <div className={styles['about-ctas']}>
                <a
                  href={resumeViewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-resume-link=""
                  data-resume-download={resumeDownloadUrl}
                  className={`${styles['btn']} btn`}
                >
                  Download Resume (PDF) ↓
                </a>
                <a href="#experience" className={`${styles['btn-outline']} btn-outline`}>
                  View Experience Timeline →
                </a>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
