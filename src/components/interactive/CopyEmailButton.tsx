'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './CopyEmailButton.module.css';

type CopyState = 'idle' | 'copied' | 'failed';

function legacyCopy(text: string): boolean {
  const previousFocus = document.activeElement as HTMLElement | null;
  const field = document.createElement('textarea');
  field.value = text;
  field.setAttribute('readonly', '');
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0;pointer-events:none';
  document.body.append(field);
  field.select();
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    field.remove();
    previousFocus?.focus({ preventScroll: true });
  }
}

export default function CopyEmailButton({ email }: { email: string }) {
  const [state, setState] = useState<CopyState>('idle');
  const [announcement, setAnnouncement] = useState('');
  const timerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastAnnouncementRef = useRef('');

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  async function handleCopy() {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(email);
        ok = true;
      } else {
        ok = legacyCopy(email);
      }
    } catch {
      ok = legacyCopy(email);
    }

    const baseMessage = ok ? 'Copied' : 'Copy failed';
    // Append a no-break space on repeats so VoiceOver announces consecutive copies.
    const nextMessage =
      baseMessage === lastAnnouncementRef.current ? `${baseMessage}\u00A0` : baseMessage;
    lastAnnouncementRef.current = nextMessage;

    setState(ok ? 'copied' : 'failed');
    setAnnouncement('');
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      setAnnouncement(nextMessage);
    });

    timerRef.current = window.setTimeout(() => {
      setState('idle');
      setAnnouncement('');
      timerRef.current = null;
    }, 2000);
  }

  return (
    <span className={styles.wrap}>
      <noscript>
        <style>{'[data-copy-email] { display: none }'}</style>
        <span className={styles.email}>{email}</span>
      </noscript>
      <button
        type="button"
        data-copy-email=""
        className={`${styles.trigger} link-sweep`}
        onClick={handleCopy}
        data-copied={state === 'copied' ? '' : undefined}
        aria-label={`Copy ${email}`}
      >
        <span className={styles.icon} aria-hidden="true">
          {state === 'copied' ? (
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3.2 8.4 6.5 11.7 13 4.8" />
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
              <path d="M10.5 5.5V3.75A1.25 1.25 0 0 0 9.25 2.5h-5.5A1.25 1.25 0 0 0 2.5 3.75v5.5A1.25 1.25 0 0 0 3.75 10.5H5.5" />
            </svg>
          )}
        </span>
        <span className={styles.email}>{email}</span>
      </button>
      <span
        className={styles.status}
        role="status"
        data-visible={state !== 'idle' ? 'true' : undefined}
      >
        {announcement}
      </span>
    </span>
  );
}
