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
  period: string;
  status: string;
  links: RowLink[];
}

export default function ProjectRow(props: Props & { children: React.ReactNode }) {
  const { name, typeLabel, period, status, links } = props;

  return (
    <li className={styles['project-row']}>
      <div className={styles['project-row-content']}>
        <h4 className={styles['project-row-name']}>{name}</h4>
        <p className={styles['project-row-type']}>{typeLabel} · {period} · {status}</p>
        <p className={styles['project-row-desc']}>{props.children}</p>
      </div>
      <div className={styles['project-row-links']}>
        {links.map(({ href, label, icon, internal }) => (
          <ProjectAction
            key={label}
            href={href}
            internal={internal}
            enabledClass={`${internal ? 'link-sweep' : 'link-retract'} ${styles['project-row-link']}`}
            disabledClass={styles['is-disabled']}
            disabledLabel={icon === 'external' ? 'No live demo' : undefined}
          >
            {icon && <Icon name={icon} size={14} />}
            {label}
          </ProjectAction>
        ))}
      </div>
    </li>
  );
}
