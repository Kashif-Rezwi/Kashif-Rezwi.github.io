import styles from './Contact.module.css';
import ActionButton from '@/components/ui/ActionButton';
import UpRightLinkArrow from '@/components/ui/UpRightLinkArrow';
import HeroDotMatrix from '@/components/interactive/HeroDotMatrix';
import { contactLinks } from '@/data/contact';
import { contactTech } from '@/lib/contact-tech';
import ContactTech from '@/components/interactive/ContactTech';

export default function Contact() {
  return (
    <section id="contact" className={`section-block ${styles['contact-section']}`}>
      <HeroDotMatrix />
      <div className={`container-site ${styles['contact-inner']}`}>
        <div className={styles['contact-content']}>
          <h2 className="section-label">Contact</h2>
          <p className={styles.invitation}>Let’s <span className="gradient-text">talk.</span></p>
          <p className={styles['contact-sub']}>
            I’m open to full-stack roles on product teams. If you’re hiring, I’d love to hear
            about your team and where I could contribute.
          </p>

          <div className={styles.actions}>
            <ActionButton
              href={`mailto:${contactLinks.email}`}
              label="Send an email"
            />
            <a
              href={contactLinks.linkedin}
              className={`${styles.linkedin} link-sweep`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>LinkedIn</span>
              <UpRightLinkArrow />
            </a>
          </div>
        </div>

        <div className={styles['contact-right-element']}>
          <ContactTech techNames={contactTech.map(({ name }) => name).join(' · ')} />
        </div>
      </div>
    </section>
  );
}
