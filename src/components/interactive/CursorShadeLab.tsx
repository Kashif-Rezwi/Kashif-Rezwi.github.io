'use client';

import { useEffect, useId } from 'react';
import {
  CURSOR_SHADES,
  DEFAULT_CURSOR_SHADE,
  wrapSwatchPaint,
  type CursorShade,
} from './cursor-shades';
import styles from './CursorShadeLab.module.css';

interface Props {
  shade: CursorShade;
  collapsed: boolean;
  paused: boolean;
  onSelect: (shade: CursorShade) => void;
  onToggleCollapsed: () => void;
  onClose: () => void;
}

const GRADIENTS = CURSOR_SHADES.filter(preset => preset.kind === 'gradient');
const SOLIDS = CURSOR_SHADES.filter(preset => preset.kind === 'solid' && !preset.pureInvert);

/** Hidden shade card mounted only via ?cursor=lab or secret portfolio triggers; closing preserves the chosen shade. */
export default function CursorShadeLab({
  shade,
  collapsed,
  paused,
  onSelect,
  onToggleCollapsed,
  onClose,
}: Props) {
  const headingId = useId();
  const optionsId = useId();
  const idPrefix = useId();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  function renderOption(preset: CursorShade, wide = false) {
    const inputId = `${idPrefix}-${preset.id}`;
    return (
      <label
        className={wide ? `${styles.option} ${styles.optionWide}` : styles.option}
        htmlFor={inputId}
        data-cursor="wrap"
        data-cursor-shade={preset.id}
        key={preset.id}
      >
        <input
          id={inputId}
          type="radio"
          name="cursor-shade"
          value={preset.id}
          checked={shade.id === preset.id}
          onChange={() => onSelect(preset)}
        />
        <span
          className={styles.gooeyBlob}
          style={{ backgroundImage: wrapSwatchPaint(preset) }}
          aria-hidden="true"
        />
        <span className={styles.name}>{preset.name}</span>
        {preset.badge && <span className={styles.badge}>{preset.badge}</span>}
      </label>
    );
  }

  return (
    <aside
      className={collapsed ? `${styles.panel} ${styles.collapsed}` : styles.panel}
      data-cursor-lab=""
      aria-labelledby={headingId}
    >
      <header className={styles.header}>
        <div className={styles.title}>
          <span
            className={`${styles.gooeyBlob} ${styles.activeBlob}`}
            style={{ backgroundImage: wrapSwatchPaint(shade) }}
            aria-hidden="true"
          />
          <h2 id={headingId}>Shades</h2>
          <span className={styles.sep} aria-hidden="true">·</span>
          <p className={styles.current} aria-live="polite">{shade.name}</p>
        </div>
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.iconButton}
            aria-label={collapsed ? 'Expand shade picker' : 'Collapse shade picker'}
            aria-expanded={!collapsed}
            aria-controls={optionsId}
            onClick={onToggleCollapsed}
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d={collapsed ? 'M3.5 10 8 5.5 12.5 10' : 'M3.5 6 8 10.5 12.5 6'} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button
            type="button"
            className={styles.iconButton}
            aria-label="Close shade picker"
            onClick={onClose}
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="m4.25 4.25 7.5 7.5m0-7.5-7.5 7.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </header>

      <div id={optionsId} className={styles.body} hidden={collapsed}>
        {paused && (
          <p className={styles.notice} role="status">
            Paused by motion or contrast settings.
          </p>
        )}

        <fieldset className={styles.group}>
          <legend>Gradients</legend>
          <div className={styles.grid}>
            {GRADIENTS.map(preset => renderOption(preset))}
          </div>
        </fieldset>

        <fieldset className={styles.group}>
          <legend>Solids</legend>
          <div className={styles.grid}>
            {SOLIDS.map(preset => renderOption(preset))}
          </div>
          <div className={styles.classicRow}>
            {renderOption(DEFAULT_CURSOR_SHADE, true)}
          </div>
        </fieldset>
      </div>
    </aside>
  );
}
