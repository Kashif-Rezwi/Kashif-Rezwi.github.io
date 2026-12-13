import styles from './SectionHeader.module.css';
/**
 * R5-6: shared section header (label overline + title + optional subtitle).
 * Kills the 5× duplicated `<div class="section-header reveal">` blocks that
 * lived in index.astro. The overline label uses the global `.section-label`
 * utility; title/subtitle are scoped here.
 */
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
