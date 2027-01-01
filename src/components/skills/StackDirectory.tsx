'use client';

import { memo, useEffect, useMemo, useRef, type CSSProperties, type ReactNode } from 'react';
import TechIcon, { type BrandPathLookup } from '@/components/icons/TechIcon';
import type { SkillEntry, SpareBucket } from '@/data/skill-inventory';
import { skillIconColor } from '@/lib/skill-icon-color';
import styles from './StackDirectory.module.css';

/** True when the directory's pinned detail footer sits outside the visible viewport below the fixed header. */
export function isSkillDetailHidden(container: HTMLElement | null): boolean {
  const detail = container?.querySelector('aside [data-skill-detail]')?.getBoundingClientRect();
  if (!detail) return false;
  const headerBottom = document.getElementById('site-header')?.getBoundingClientRect().bottom ?? 0;
  return detail.bottom <= headerBottom || detail.top >= window.innerHeight;
}

export function SkillDetail({ entry }: { entry?: SkillEntry }) {
  let phrase: ReactNode = 'Select any skill to explore.';
  if (entry) {
    const { note, noteEmphasis } = entry;
    const emphasisAt = note.indexOf(noteEmphasis);
    phrase = emphasisAt < 0 ? note : (
      <>
        {note.slice(0, emphasisAt)}<span data-note-emphasis="">{noteEmphasis}</span>{note.slice(emphasisAt + noteEmphasis.length)}
      </>
    );
  }

  return (
    <div className={styles.detail} data-skill-detail="" data-note-state={entry ? 'selected' : 'idle'}>
      <div key={entry?.id ?? 'idle'} className={styles.notePanel} data-note-panel="">
        <strong className={styles.noteHeading}>{entry?.name ?? 'Ideas compile here.'}</strong>
        <p className={styles.notePhrase} data-skill-note={entry ? '' : undefined} data-skill-hint={entry ? undefined : ''}>
          {phrase}
        </p>
      </div>
    </div>
  );
}

type Group = { label: string; entries: readonly SkillEntry[] };

function StackDirectory({
  core, groups, selected, preview, pressed, onPreview, onSelect, header, previewBucket, interactive = true, totalCount, iconPaths,
}: {
  core?: boolean;
  groups: readonly Group[];
  selected: string | null;
  preview: string | null;
  pressed?: ReadonlySet<string>;
  onPreview: (id: string | null) => void;
  onSelect: (id: string) => void;
  header?: ReactNode;
  interactive?: boolean;
  previewBucket?: SpareBucket | null;
  totalCount?: number;
  iconPaths: BrandPathLookup;
}) {
  const { entriesById, iconStyles } = useMemo(() => {
    const entries = new Map<string, SkillEntry>();
    const stylesMap = new Map<string, CSSProperties>();
    for (const group of groups) {
      for (const item of group.entries) {
        entries.set(item.id, item);
        stylesMap.set(item.id, {
          '--brand': item.brandLight,
          '--brand-dark': item.brand,
          '--icon-light': skillIconColor(item.brandLight, false),
          '--icon-dark': skillIconColor(item.brand, true),
        } as CSSProperties);
      }
    }
    return { entriesById: entries, iconStyles: stylesMap };
  }, [groups]);

  const visibleCount = entriesById.size;
  const countLabel = core
    ? `${visibleCount} core`
    : totalCount && visibleCount !== totalCount
      ? `${visibleCount} / ${totalCount}`
      : `${visibleCount} skills`;
  const entry = selected ? entriesById.get(selected) : undefined;
  const listRef = useRef<HTMLDivElement>(null);
  const groupKey = groups.map(({ label }) => label).join('|');

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = 0;
  }, [groupKey]);

  useEffect(() => {
    const list = listRef.current;
    const row = list?.querySelector('[data-skill-id][aria-pressed="true"]');
    if (!list || !row) return;
    const bounds = list.getBoundingClientRect();
    const target = row.getBoundingClientRect();
    // Keep the category heading with a newly revealed skill when both fit.
    if (target.top >= bounds.top && target.bottom <= bounds.bottom) return;
    const heading = row.closest('ul')?.previousElementSibling?.getBoundingClientRect();
    if (heading && heading.top < bounds.top && target.bottom - heading.top <= list.clientHeight) {
      list.scrollTop += heading.top - bounds.top;
    } else if (target.top < bounds.top) list.scrollTop += target.top - bounds.top;
    else if (target.bottom > bounds.bottom) list.scrollTop += target.bottom - bounds.bottom;
  }, [selected, groupKey]);

  return (
    <aside className={styles.card} data-skill-rail={core ? '' : undefined} data-kit-rail={!core ? '' : undefined}
      data-core={Boolean(core)} aria-label={core ? 'Core stack' : 'All technical skills'}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && selected) {
          event.stopPropagation();
          onSelect(selected);
        }
      }}>
      <div className={styles.cardHeader}>
        <div className={styles.cardTitleGroup}>
          <svg
            className={styles.headerIcon}
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m12 2 10 5-10 5L2 7z" />
            <path d="m2 17 10 5 10-5" />
            <path d="m2 12 10 5 10-5" />
          </svg>
          <h3 className={styles.title}>{core ? 'Core stack' : 'Tech stack'}</h3>
        </div>
        <span className={styles.count}>{countLabel}</span>
      </div>
      {header}
      <div className={styles.inventory} ref={listRef} data-stack-list="" tabIndex={interactive ? undefined : 0}>
        {groups.map(({ label, entries }) => (
          <div className={styles.group} key={label}>
            <h4>{label}</h4>
            <ul className={styles.list}>
              {entries.map((item) => (
                <li key={item.id}>
                  <button type="button" disabled={!interactive} data-skill-id={item.id} data-active={preview === item.id || previewBucket === item.bucket}
                    data-pressed={pressed?.has(item.id) ?? false}
                    aria-pressed={selected === item.id}
                    style={iconStyles.get(item.id)}
                    onPointerEnter={(event) => { if (event.pointerType === 'mouse') onPreview(item.id); }}
                    onPointerLeave={() => onPreview(null)}
                    onFocus={(event) => { if (event.currentTarget.matches(':focus-visible')) onPreview(item.id); }}
                    onBlur={() => onPreview(null)}
                    onClick={() => onSelect(item.id)}>
                    <span className={styles.icon} aria-hidden="true"><TechIcon name={item.icon} paths={iconPaths} size={18} /></span>
                    <span className={styles.name}>{item.name}</span>
                    {item.keyLabel && <kbd aria-hidden="true">{item.keyLabel}</kbd>}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <SkillDetail entry={entry} />
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {entry ? `${entry.name}. ${entry.note}` : ''}
      </span>
    </aside>
  );
}

export default memo(StackDirectory);
