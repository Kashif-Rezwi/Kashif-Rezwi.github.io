import type { AnchorHTMLAttributes } from 'react';
import styles from './ActionButton.module.css';

type ActionArrow = 'down' | 'right' | 'up-right' | 'left';
type ActionVariant = 'primary' | 'outline' | 'pill';
type ActionSize = 'md' | 'sm';

const ARROW_PATHS: Record<ActionArrow, string> = {
  down: 'M8 3v10M3.5 8.5 8 13l4.5-4.5',
  right: 'M3 8h10M8.5 3.5 13 8l-4.5 4.5',
  'up-right': 'M4.5 11.5 11.5 4.5M5 4.5h6.5V11',
  left: 'M13 8H3M7.5 3.5 3 8l4.5 4.5',
};

function ArrowGlyph({ direction }: { direction: ActionArrow }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={ARROW_PATHS[direction]} />
    </svg>
  );
}

interface ActionButtonProps
  extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'children' | 'href'> {
  href?: string;
  label: string;
  variant?: ActionVariant;
  size?: ActionSize;
  arrow?: ActionArrow;
  magnetic?: boolean;
  disabledTitle?: string;
  'data-resume-link'?: string;
  'data-resume-download'?: string;
}

export default function ActionButton({
  href,
  label,
  variant = 'primary',
  size = 'md',
  arrow = 'right',
  magnetic = false,
  disabledTitle = 'Not deployed yet',
  className = '',
  ...rest
}: ActionButtonProps) {
  const leading = arrow === 'left';
  const classes = [
    styles.button,
    styles[variant],
    styles[size],
    leading ? styles.leading : '',
    !href ? styles.disabled : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const iconWell = (
    <span className={styles.well} aria-hidden="true">
      <span className={`${styles.iconTrack} ${styles[`dir-${arrow}`]}`}>
        <ArrowGlyph direction={arrow} />
        <ArrowGlyph direction={arrow} />
      </span>
    </span>
  );

  const labelTrack = (
    <span className={styles.labelTrack}>
      <span className={styles.labelPrimary}>{label}</span>
      <span className={styles.labelClone} aria-hidden="true">
        {label}
      </span>
    </span>
  );

  const inner = (
    <span className={styles.inner} data-cursor-visual={magnetic ? '' : undefined}>
      {leading && iconWell}
      {labelTrack}
      {!leading && iconWell}
    </span>
  );

  if (!href) {
    return (
      <span className={classes} aria-disabled="true" title={disabledTitle} data-cursor="off">
        {inner}
      </span>
    );
  }

  return (
    <a
      href={href}
      className={classes}
      data-cursor={magnetic ? 'orb-magnetic' : 'orb'}
      {...rest}
    >
      {inner}
    </a>
  );
}
