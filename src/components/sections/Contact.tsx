import styles from './Contact.module.css';
import ActionButton from '@/components/ui/ActionButton';
import CopyEmailButton from '@/components/interactive/CopyEmailButton';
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
        <div className={styles['contact-left-layout']}>
          <SocialRail label="Contact and social profiles" className={styles['contact-social-rail']} linkClassName={styles['contact-social-btn']} />

          <GlassPanel variant="panel" className={`${styles['contact-content']} glass-role-surface`}>
            <p className="section-label">Contact</p>
            <h2 className={styles['contact-heading']}>
              Let’s build something{' '}
              <br />
              <span className="gradient-text">worth shipping.</span>
            </h2>
            <p className={styles['contact-sub']}>
              I’m based in Kolkata and open to full-stack roles on product teams. Get in touch by
              email or LinkedIn.
            </p>

            <div className={styles['contact-ctas']}>
              <ActionButton
                href={`mailto:${contactLinks.email}`}
                label="Send an email"
                variant="primary"
                arrow="right"
              />
              <CopyEmailButton email={contactLinks.email} />
            </div>

            <div className={styles['contact-extra-meta']}>
              <a
                href="tel:+919883909187"
                className={`${styles['contact-meta-link']} link-sweep`}
              >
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

        <div className={styles['contact-right-element']}>
          <ContactTech techNames={contactTech.map(({ name }) => name).join(' · ')} />
        </div>
      </div>
    </section>
  );
}
