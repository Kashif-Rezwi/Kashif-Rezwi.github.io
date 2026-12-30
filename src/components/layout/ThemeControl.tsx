import { Fragment } from 'react';
import styles from './ThemeControl.module.css';
import Icon from '@/components/icons/Icon';

interface Props {
  // The desktop and mobile controls render together and need distinct input IDs.
  idPrefix?: string;
}

const choices = [
  { value: 'system', icon: 'system', label: 'System theme' },
  { value: 'light', icon: 'sun', label: 'Light theme' },
  { value: 'dark', icon: 'moon', label: 'Dark theme' },
] as const;

export default function ThemeControl({ idPrefix = '' }: Props) {
  return (
    <fieldset data-theme-group="" className={styles['theme-control']}>
      <legend className="sr-only">Color theme</legend>
      <span className={styles['theme-control-thumb']} aria-hidden="true"></span>
      {choices.map(({ value, icon, label }) => {
        const id = `${idPrefix}theme-${value}`;
        return (
          <Fragment key={value}>
            <input
              className={styles['theme-input']}
              id={id}
              name={`${idPrefix}portfolio-theme-control`}
              type="radio"
              value={value}
              defaultChecked={value === 'system'}
              data-theme-control=""
            />
            <label
              className={`${styles['theme-choice']} ${styles[`choice-${value}`]}`}
              data-theme-choice={value}
              htmlFor={id}
              data-cursor="magnetic"
              title={`Use ${label.toLowerCase()}`}
            >
              <Icon name={icon} size={15} />
              <span className="sr-only">{label}</span>
            </label>
          </Fragment>
        );
      })}
    </fieldset>
  );
}
