import styles from './Contact.module.css';
/** Contact layout and dot field; glyph rendering is provided by Nanodes. */
import HeroDotMatrix from '@/components/interactive/HeroDotMatrix';
import Icon from '@/components/icons/Icon';
import GlassPanel from '@/components/ui/GlassPanel';
import ContactTech from '@/components/interactive/ContactTech';

interface Props {
  links: {
    email: string;
    github: string;
    linkedin: string;
    leetcode?: string;
    devto: string;
  };
}

export default function Contact(props: Props) {
  const { links } = props;

  return (
    <section id="contact" className={`section-block ${styles['contact-section']}`}>
      <HeroDotMatrix />
      <div className={`container-site ${styles['contact-inner']}`}>
        {/* Main Left Column: Vertical Social Rail + Text Content (Identical to Hero layout) */}
        <div className={styles['contact-left-layout']}>
          {/* Vertical Social Links Rail */}
          <nav className={styles['contact-social-rail']} aria-label="Contact and social profiles">
            <a
              href={links.github}
              className={styles['contact-social-btn']}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub profile"
              title="GitHub"
            >
              <Icon name="github" size={24} strokeWidth={2.2} />
            </a>
            <a
              href={links.linkedin}
              className={styles['contact-social-btn']}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn profile"
              title="LinkedIn"
            >
              <Icon name="linkedin" size={30} strokeWidth={2.2} />
            </a>
            {links.leetcode && (
              <a
                href={links.leetcode}
                className={styles['contact-social-btn']}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LeetCode profile"
                title="LeetCode"
              >
                <Icon name="leetcode" size={24} strokeWidth={2.2} />
              </a>
            )}
            <a
              href={links.devto}
              className={styles['contact-social-btn']}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="dev.to blog"
              title="dev.to"
            >
              <Icon name="devto" size={24} strokeWidth={2.2} />
            </a>
          </nav>

          {/* Identity & Contact text block */}
          <GlassPanel variant="panel" class={`${styles['contact-content']} glass-role-surface`}>
            <p className="section-label">Contact</p>
            <h2 className={styles['contact-heading']}>
              Let's build something
              <br />
              <span className="gradient-text">worth shipping.</span>
            </h2>
            <p className={styles['contact-sub']}>
              For freelance projects and conversations, reach me by email or phone, or find me on GitHub,
              LinkedIn, and dev.to.
            </p>

            {/* CTA row */}
            <div className={styles['contact-ctas']}>
              <a href={`mailto:${links.email}`} className="btn">
                Send an email →
              </a>
              <span className={styles['contact-email-plain']}>{links.email}</span>
            </div>

            {/* Extra Direct Meta (Phone & Location) */}
            <div className={styles['contact-extra-meta']}>
              <a href={`tel:9883909187`} className={styles['contact-meta-link']}>
                <Icon name="phone" size={15} />
                +91 98839 09187
              </a>
              <span className={styles['contact-meta-location']}>
                <Icon name="location" size={15} />
                Kolkata, West Bengal, India
              </span>
            </div>
          </GlassPanel>
        </div>

        {/* Right Column: Pure Borderless High-Density ASCII Visual Element (Symmetrically aligned like Hero Portrait) */}
        <div className={styles['contact-right-element']}>
          <ContactTech />
        </div>
      </div>
    </section>
  );
}
