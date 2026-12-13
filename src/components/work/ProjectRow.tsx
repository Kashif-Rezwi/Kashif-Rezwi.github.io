import styles from './ProjectRow.module.css';
/**
 * Secondary project row — R3-C grammar for non-flagship projects.
 * One line of metadata, one compact description (slot, may contain inline
 * links), and icon+text actions. Claim labels (Personal / Hackathon / …)
 * stay visible per the evidence ledger.
 */
import Icon from '@/components/icons/Icon';

interface RowLink {
  /** Optional: a `disabled` link has no destination yet. */
  href?: string;
  label: string;
  icon?: 'repository' | 'external' | 'case-study';
  /** Same-site link (e.g. a case study): rendered without target=_blank. */
  internal?: boolean;
  /** No destination yet (e.g. Live before a deployment exists): rendered as a
      dimmed, non-interactive span so the row's link anatomy stays consistent. */
  disabled?: boolean;
}

interface Props {
  name: string;
  typeLabel: string;
  links: RowLink[];
}

export default function ProjectRow(props: Props & { children: React.ReactNode }) {
  const { name, typeLabel, links } = props;

  return (
    <li className={styles['project-row']}>
      <div className={styles['project-row-header']}>
        <span className={styles['project-row-name']}>{name}</span>
        <span className={styles['project-row-type']}>{typeLabel}</span>
      </div>
      <p className={styles['project-row-desc']}>{props.children}</p>
      <div className={styles['project-row-links']}>
        {links.map((link) =>
          link.disabled || !link.href ? (
            <span
              key={link.label}
              className={`${styles['project-row-link']} ${styles['is-disabled']}`}
              aria-disabled="true"
              title="Not deployed yet"
            >
              {link.icon && <Icon name={link.icon} size={14} />}
              {link.label}
            </span>
          ) : (
            <a
              key={link.label}
              href={link.href}
              className={`link-accent ${styles['project-row-link']}`}
              {...(link.internal ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
            >
              {link.icon && <Icon name={link.icon} size={14} />}
              {link.label}
            </a>
          ),
        )}
      </div>
    </li>
  );
}
