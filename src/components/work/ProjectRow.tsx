import styles from './ProjectRow.module.css';
/**
 * Secondary project row — R3-C grammar for non-flagship projects.
 * One line of metadata, one compact description (slot, may contain inline
 * links), and icon+text actions. Claim labels (Personal / Hackathon / …)
 * stay visible per the evidence ledger.
 */
import ProjectAction from './ProjectAction';
import Icon from '@/components/icons/Icon';

interface RowLink {
  href?: string;
  label: string;
  icon?: 'repository' | 'external' | 'case-study';
  /** Same-site link (e.g. a case study): rendered without target=_blank. */
  internal?: boolean;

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
        {links.map(({ href, label, icon, internal }) => (
          <ProjectAction
            key={label}
            href={href}
            internal={internal}
            enabledClass={`link-accent ${styles['project-row-link']}`}
            disabledClass={`${styles['project-row-link']} ${styles['is-disabled']}`}
          >
            {icon && <Icon name={icon} size={14} />}
            {label}
          </ProjectAction>
        ))}
      </div>
    </li>
  );
}
