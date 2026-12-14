import styles from './Contact.module.css';
/** Contact layout and dot field; glyph rendering is provided by Nanodes. */
import HeroDotMatrix from '@/components/interactive/HeroDotMatrix';
import { contactLinks } from '@/data/contact';
import SocialRail from '@/components/ui/SocialRail';
import Icon from '@/components/icons/Icon';
import GlassPanel from '@/components/ui/GlassPanel';
import { contactTech } from '@/lib/contact-tech';
import ContactTech from '@/components/interactive/ContactTech';

export default function Contact() {
  return (
    <section id="contact" className={`section-block ${styles['contact-section']}`}>
      <HeroDotMatrix />
      <div className={`container-site ${styles['contact-inner']}`}>
        {/* Main Left Column: Vertical Social Rail + Text Content (Identical to Hero layout) */}
        <div className={styles['contact-left-layout']}>
          {/* Vertical Social Links Rail */}
          <SocialRail label="Contact and social profiles" className={styles['contact-social-rail']} linkClassName={styles['contact-social-btn']} />

          {/* Identity & Contact text block */}
          <GlassPanel variant="panel" className={`${styles['contact-content']} glass-role-surface`}>
            <p className="section-label">Contact</p>
            <h2 className={styles['contact-heading']}>
              Let&apos;s build something
              <br />
              <span className="gradient-text">worth shipping.</span>
            </h2>
            <p className={styles['contact-sub']}>
              For freelance projects and conversations, reach me by email or phone, or find me on GitHub,
              LinkedIn, and dev.to.
            </p>

            {/* CTA row */}
            <div className={styles['contact-ctas']}>
              <a href={`mailto:${contactLinks.email}`} className="btn">
                Send an email →
              </a>
              <span className={styles['contact-email-plain']}>{contactLinks.email}</span>
            </div>

            {/* Extra Direct Meta (Phone & Location) */}
            <div className={styles['contact-extra-meta']}>
              <a href="tel:+919883909187" className={styles['contact-meta-link']}>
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
          <ContactTech techNames={contactTech.map(({ name }) => name).join(' · ')} />
        </div>
      </div>
    </section>
  );
}
