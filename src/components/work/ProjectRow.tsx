import styles from './ProjectRow.module.css';
import ProjectAction from './ProjectAction';
import Icon from '@/components/icons/Icon';

interface RowLink {
  href?: string;
  label: string;
  icon?: 'repository' | 'external' | 'case-study';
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
            enabledClass={`${internal ? 'link-sweep' : 'link-retract'} ${styles['project-row-link']}`}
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
