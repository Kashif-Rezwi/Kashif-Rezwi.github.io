import styles from './SectionHeader.module.css';
interface Props {
  label: string;
  title: string;
  subtitle?: string;
}

export default function SectionHeader(props: Props) {
  const { label, title, subtitle } = props;

  return (
    <div className={`${styles['section-header']} reveal`}>
      <p className="section-label">{label}</p>
      <h2 className={styles['section-title']}>{title}</h2>
      {subtitle && <p className={styles['section-subtitle']}>{subtitle}</p>}
    </div>
  );
}
