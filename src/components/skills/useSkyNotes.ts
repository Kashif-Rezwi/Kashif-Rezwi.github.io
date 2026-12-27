'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

type SkyMessage = { id: number; text: string };
const EXIT_MS = 260;
const STATUS_MS = 3400;

/** One current note and, briefly, one departing note. Timers never survive unmount. */
export function useSkyNotes() {
  const [sent, setSent] = useState<SkyMessage | null>(null);
  const [departing, setDeparting] = useState<SkyMessage | null>(null);
  const current = useRef<SkyMessage | null>(null);
  const sequence = useRef(0);
  const expiry = useRef<number | null>(null);
  const departure = useRef<number | null>(null);

  const cancelTimers = useCallback(() => {
    if (expiry.current !== null) clearTimeout(expiry.current);
    if (departure.current !== null) clearTimeout(departure.current);
    expiry.current = null;
    departure.current = null;
  }, []);
  useEffect(() => cancelTimers, [cancelTimers]);

  const clearNote = useCallback(() => {
    cancelTimers();
    current.current = null;
    setSent(null);
    setDeparting(null);
  }, [cancelTimers]);

  const retire = useCallback((message: SkyMessage | null) => {
    if (departure.current !== null) clearTimeout(departure.current);
    departure.current = null;
    if (!message || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDeparting(null);
      return;
    }
    setDeparting(message);
    departure.current = window.setTimeout(() => {
      departure.current = null;
      setDeparting(null);
    }, EXIT_MS);
  }, []);

  const note = useCallback((text: string, persist = false) => {
    if (expiry.current !== null) clearTimeout(expiry.current);
    expiry.current = null;
    retire(current.current);
    const message = { id: ++sequence.current, text };
    current.current = message;
    setSent(message);
    if (!persist) {
      expiry.current = window.setTimeout(() => {
        expiry.current = null;
        retire(current.current);
        current.current = null;
        setSent(null);
      }, STATUS_MS);
    }
  }, [retire]);

  return { sent, departing, note, clearNote };
}
