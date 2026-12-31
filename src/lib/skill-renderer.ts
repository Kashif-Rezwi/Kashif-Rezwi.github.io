// Self-hosted, cached loader for the on-demand 3D Headless MacBook renderer.
// - Zero external CDNs or import maps: Next.js bundles & tree-shakes pure Three.js into a lazy chunk.
// - Parallelizes the lazy JS chunk import and the GLB fetch, caching both in memory for the session
//   and persisting the versioned GLB in browser Cache Storage across visits.

import type { mount as mountFn } from '@/lib/skills-scene/scene';

interface SkillRendererModule {
  mount: typeof mountFn;
}

interface SkillAssets {
  module: Promise<SkillRendererModule>;
  model: Promise<ArrayBuffer>;
}

const CACHE_NAME = 'skills-3d-v1';
const memoryCache = new Map<string, SkillAssets>();
const internalsCache = new Map<string, Promise<ArrayBuffer>>();

/** True when the browser supports WebGL2. */
export function canRunSkillRenderer(): boolean {
  return Boolean(window.WebGL2RenderingContext);
}

/** True on connections where speculative prefetching would be unwelcome. */
export function shouldSkipPrewarm(): boolean {
  const connection = (navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  }).connection;
  return Boolean(connection?.saveData) || /(^|-)2g$/.test(connection?.effectiveType ?? '');
}

/**
 * Defers speculative asset loading until after page load and an idle opportunity.
 * The idle deadline ensures the prefetch does not wait indefinitely. Returns a cancel function.
 */
export function runAfterLoadIdle(task: () => void): () => void {
  let cancelled = false;
  let idleId = 0;
  let timerId = 0;
  const run = () => {
    if (!cancelled) task();
  };
  const schedule = () => {
    if (typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(run, { timeout: 3000 });
    } else {
      timerId = window.setTimeout(run, 1500);
    }
  };
  if (document.readyState === 'complete') schedule();
  else window.addEventListener('load', schedule, { once: true });
  return () => {
    cancelled = true;
    window.removeEventListener('load', schedule);
    if (idleId) window.cancelIdleCallback(idleId);
    if (timerId) window.clearTimeout(timerId);
  };
}

/**
 * Fetches the versioned GLB from persistent Cache Storage when available (instant on return visits),
 * storing fresh copies and pruning older `?v=` revisions cleanly.
 */
async function fetchCachedModel(modelUrl: string): Promise<ArrayBuffer> {
  const asset = new URL(modelUrl, location.href);
  const resolvedUrl = asset.href;
  let store: Cache | null = null;
  try {
    if ('caches' in window) {
      store = await window.caches.open(CACHE_NAME);
      const cached = await store.match(resolvedUrl);
      if (cached?.ok) return await cached.arrayBuffer();
    }
  } catch {
    // Storage may be denied even when the API exists; network loading still works.
    store = null;
  }

  const response = await fetch(resolvedUrl);
  if (!response.ok) throw new Error('Skills asset unavailable');

  if (store) {
    // Persist in background and prune stale `?v=` GLB revisions without blocking mount.
    const copy = response.clone();
    void store.put(resolvedUrl, copy).then(async () => {
      if (!asset.searchParams.has('v')) return;
      const keys = await store.keys();
      await Promise.all(
        keys
          .filter((req) => {
            const cached = new URL(req.url);
            return cached.href !== resolvedUrl && cached.origin === asset.origin
              && cached.pathname === asset.pathname && cached.searchParams.has('v');
          })
          .map((req) => store.delete(req)),
      );
    }).catch(() => {});
  }

  return response.arrayBuffer();
}

/**
 * Starts (or reuses) the lazy Three.js renderer chunk and the cached GLB download in parallel.
 * Failed attempts are evicted so a later call can retry cleanly.
 */
export function warmSkillAssets(modelUrl: string): SkillAssets {
  const hit = memoryCache.get(modelUrl);
  if (hit) return hit;

  const entry: SkillAssets = {
    module: import('@/lib/skills-scene/scene'),
    model: fetchCachedModel(modelUrl),
  };
  const evict = () => {
    if (memoryCache.get(modelUrl) === entry) memoryCache.delete(modelUrl);
  };
  entry.module.catch(evict);
  entry.model.catch(evict);
  memoryCache.set(modelUrl, entry);
  return entry;
}

/**
 * On-demand cached loader for the optional MacBook internals GLB.
 * Never bundled into base prewarm; deduplicates concurrent requests and evicts failures cleanly.
 */
export function loadSkillInternals(internalsUrl: string): Promise<ArrayBuffer> {
  const hit = internalsCache.get(internalsUrl);
  if (hit) return hit;

  const request = fetchCachedModel(internalsUrl);
  request.catch(() => {
    if (internalsCache.get(internalsUrl) === request) {
      internalsCache.delete(internalsUrl);
    }
  });
  internalsCache.set(internalsUrl, request);
  return request;
}
