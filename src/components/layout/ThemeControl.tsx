import styles from './ThemeControl.module.css';
import Icon from '@/components/icons/Icon';
/**
 * Theme color control: system / light / dark segmented control.
 *
 * Rendered in the header on desktop and (optionally, via `idPrefix`) inside
 * the mobile drawer. Each instance must use a distinct `idPrefix` so the
 * radio inputs keep unique ids in the same document.
 */
interface Props {
  idPrefix?: string;
}

export default function ThemeControl(props: Props) {
  const { idPrefix = '' } = props;
  const themeSystem = `${idPrefix}theme-system`;
  const themeLight = `${idPrefix}theme-light`;
  const themeDark = `${idPrefix}theme-dark`;

  return (
    <fieldset data-theme-group="" className={styles['theme-control']}>
      <legend className="sr-only">Color theme</legend>
      <span className={styles['theme-control-thumb']} aria-hidden="true"></span>

      <input
        className={styles['theme-input']}
        id={themeSystem}
        name={`${idPrefix}portfolio-theme-control`}
        type="radio"
        value="system"
        defaultChecked
        data-theme-control=""
      />
      <label
        className={`${styles['theme-choice']} ${styles['choice-system']}`}
        data-theme-choice="system"
        htmlFor={themeSystem}
        title="Use system theme"
      >
        <Icon name="system" size={15} />
        <span className="sr-only">System theme</span>
      </label>

      <input
        className={styles['theme-input']}
        id={themeLight}
        name={`${idPrefix}portfolio-theme-control`}
        type="radio"
        value="light"
        data-theme-control=""
      />
      <label
        className={`${styles['theme-choice']} ${styles['choice-light']}`}
        htmlFor={themeLight}
        title="Use light theme"
      >
        <Icon name="sun" size={15} />
        <span className="sr-only">Light theme</span>
      </label>

      <input
        className={styles['theme-input']}
        id={themeDark}
        name={`${idPrefix}portfolio-theme-control`}
        type="radio"
        value="dark"
        data-theme-control=""
      />
      <label
        className={`${styles['theme-choice']} ${styles['choice-dark']}`}
        htmlFor={themeDark}
        title="Use dark theme"
      >
        <Icon name="moon" size={15} />
        <span className="sr-only">Dark theme</span>
      </label>
    </fieldset>
  );
}
