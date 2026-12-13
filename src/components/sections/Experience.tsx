import styles from './Experience.module.css';
/**
 * R5-6 section partition: Experience (was part of index.astro).
 * Markup + scoped styles relocated verbatim from index.astro.
 */
import SectionHeader from '@/components/ui/SectionHeader';

export default function Experience() {
  return (
    <section id="experience" className={`section-block ${styles['exp-bg']}`}>
      <div className="container-site">
        <SectionHeader label="Experience" title="Where I've worked" />

        <div className={styles['experience-list']}>
          {/* Brand Exponents */}
          <article className={`${styles['exp-item']} reveal`}>
            <div className={styles['exp-timeline-marker']} aria-hidden="true"></div>
            <div className={styles['exp-content']}>
              <div className={styles['exp-header']}>
                <div>
                  <h3 className={styles['exp-title']}>Full Stack Developer</h3>
                  <p className={styles['exp-company']}>
                    Brand Exponents Creatives Pvt Ltd
                    <span className={styles['exp-badge']}>Swipe One · Swipe Pages</span>
                  </p>
                </div>
                <p className={styles['exp-period']}>Oct 2023 – Aug 2025</p>
              </div>
              <div className={styles['exp-product']}>
                <h4 className={styles['exp-product-title']}>Swipe One</h4>
                <ul className={styles['exp-bullets']}>
                  <li>
                    <p className={styles['exp-group-label']}>Guided workflow creation</p>
                    <p className={styles['exp-group-text']}>
                      Built guided workflow creation with use-case templates, sequential click-to-add nodes,
                      and a MongoDB workflow-template schema. A centralized template dashboard gave users a
                      structured starting point instead of blank-canvas setup.
                    </p>
                  </li>
                  <li>
                    <p className={styles['exp-group-label']}>Workflow analytics</p>
                    <p className={styles['exp-group-text']}>
                      Built workflow analytics with Recharts visualizations, a Node.js backend, and a
                      ClickHouse database layer, displaying metrics to the interface for monitoring workflow
                      activity and performance.
                    </p>
                  </li>
                  <li>
                    <p className={styles['exp-group-label']}>AI workflow configuration</p>
                    <p className={styles['exp-group-text']}>
                      Integrated AI workflow configuration in a chat-based assistant, mapping natural-language
                      requests to valid nodes and using profile context to draft email-node content. Users
                      could refine workflows through follow-up input.
                    </p>
                  </li>
                  <li>
                    <p className={styles['exp-group-label']}>CRM &amp; campaign interfaces</p>
                    <p className={styles['exp-group-text']}>
                      Implemented React and TypeScript interfaces for contacts, leads, contact properties, and
                      email/WhatsApp campaign dashboards, supporting customer-record management and campaign
                      outreach.
                    </p>
                  </li>
                  <li>
                    <p className={styles['exp-group-label']}>Launch &amp; production support</p>
                    <p className={styles['exp-group-text']}>
                      Answered product questions, diagnosed customer issues, shipped hotfixes, and supported
                      deployments for the initial release and two AppSumo campaigns. The first campaign
                      onboarded 4,000+ users.
                    </p>
                  </li>
                </ul>
              </div>
              <div className={styles['exp-product']}>
                <h4 className={styles['exp-product-title']}>Swipe Pages</h4>
                <ul className={styles['exp-bullets']}>
                  <li>
                    <p className={styles['exp-group-label']}>Shared Template Library</p>
                    <p className={styles['exp-group-text']}>
                      Delivered the shared Landing Page/Funnel Template Library across frontend, backend, and
                      REST APIs, with screenshot browsing and iframe device previews. Loaded HTML and builder
                      data from S3-compatible storage on demand to initialize selected templates.
                    </p>
                  </li>
                  <li>
                    <p className={styles['exp-group-label']}>Reusable integrations</p>
                    <p className={styles['exp-group-text']}>
                      Refactored Workflow Builder integrations around shared configuration, property
                      selection, field mapping, and field-name matching while isolating provider-specific
                      behavior. Reused these patterns across SendFox, ActiveCampaign, AWeber, and other
                      connectors, reducing repeated mapping logic.
                    </p>
                  </li>
                  <li>
                    <p className={styles['exp-group-label']}>Cross-product infinite pagination</p>
                    <p className={styles['exp-group-text']}>
                      Built template/media infinite pagination across Swipe Pages and Swipe One with
                      IntersectionObserver and React Query request guards, appending pages without overlapping
                      requests and preserving loaded results during loading and errors.
                    </p>
                  </li>
                  <li>
                    <p className={styles['exp-group-label']}>Responsive builder controls</p>
                    <p className={styles['exp-group-text']}>
                      Contributed typography and named-color controls to the shared Landing Page/Funnel
                      builder, binding breakpoint-specific settings to an isolated iframe canvas so users
                      could adjust styles across device views.
                    </p>
                  </li>
                  <li>
                    <p className={styles['exp-group-label']}>Swipe Genie</p>
                    <p className={styles['exp-group-text']}>
                      Built the original Swipe Genie orchestration that routed business-specific answers to
                      asynchronous builder functions, preserving conversation context and limiting failed
                      executions to three attempts to support guided page generation.
                    </p>
                  </li>
                </ul>
              </div>
              <div className={styles['exp-tech']}>
                {[
                  'React',
                  'Next.js',
                  'TypeScript',
                  'Tailwind CSS',
                  'Redux',
                  'React Query',
                  'React Flow',
                  'Recharts',
                  'Ant Design',
                  'Radix UI',
                  'Node.js',
                  'Express',
                  'REST APIs',
                  'Background Jobs',
                  'Webhooks',
                  'MongoDB',
                  'ClickHouse',
                  'Redis',
                  'RabbitMQ',
                  'DigitalOcean S3',
                  'Vercel AI SDK',
                  'LLM Inference Integration',
                  'Tool Calling',
                  'Docker',
                  'GitHub Actions',
                  'CI/CD',
                  'Sentry',
                ].map((t) => (
                  <span key={t} className="tech-tag">
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </article>

          {/* Nexus */}
          <article className={`${styles['exp-item']} reveal delay-100`}>
            <div className={styles['exp-timeline-marker']} aria-hidden="true"></div>
            <div className={styles['exp-content']}>
              <div className={styles['exp-header']}>
                <div>
                  <h3 className={styles['exp-title']}>Frontend Developer</h3>
                  <p className={styles['exp-company']}>
                    Nexus Software Solutions
                    <span className={styles['exp-badge']}>UBMe</span>
                  </p>
                </div>
                <p className={styles['exp-period']}>Jun 2023 – Aug 2023</p>
              </div>
              <ul className={styles['exp-bullets']}>
                <li>
                  <p className={styles['exp-group-label']}>Calendar &amp; timezone handling</p>
                  <p className={styles['exp-group-text']}>
                    Built a reusable calendar wrapper that centralized styling and configuration. Implemented
                    timezone-aware event and booking displays with Day.js and Moment.js, including UTC/local
                    conversion and date changes across regions.
                  </p>
                </li>
                <li>
                  <p className={styles['exp-group-label']}>React interfaces &amp; real-time features</p>
                  <p className={styles['exp-group-text']}>
                    Built responsive React interfaces with hooks and Redux for client-facing applications,
                    including UBMe, an event-management platform. Collaborated on WebSocket-based chat that
                    displayed live messages without manual refresh.
                  </p>
                </li>
                <li>
                  <p className={styles['exp-group-label']}>API integration</p>
                  <p className={styles['exp-group-text']}>
                    Integrated REST APIs with Axios/Fetch and implemented CRUD interactions for booking and
                    scheduling flows, collaborating with designers and engineers on reusable components and
                    consistent interface behavior.
                  </p>
                </li>
              </ul>
              <div className={styles['exp-tech']}>
                {['React', 'MUI', 'Redux', 'WebSocket', 'JavaScript', 'Day.js', 'Moment.js', 'Axios'].map(
                  (t) => (
                    <span key={t} className="tech-tag">
                      {t}
                    </span>
                  ),
                )}
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
