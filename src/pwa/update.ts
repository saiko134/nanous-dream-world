/**
 * A new version always comes first: as soon as one is online, no game starts
 * any more until this device has it. A level that is being played may be
 * finished, and nothing that was earned is lost: the save stays where it is.
 *
 * How it knows: every build has a number (in index.html) and the site says in
 * version.json which one is the newest. Without internet nobody can tell, and
 * then you simply play what you have.
 */
import { create } from 'zustand';

export interface Latest {
  build: string;
  version: string;
  title: string;
  /** how many files the new version stores on this device */
  files: number;
}
interface UpdateState {
  /** the newer version that is online (null: this is the newest one, as far as we know) */
  next: Latest | null;
  step: 'ask' | 'busy' | 'late' | 'offline';
  /** 0 to 1, while it is being fetched */
  part: number;
  /** "play for now" lasts until this moment */
  freeUntil: number;
}
export const useUpdate = create<UpdateState>()(() => ({ next: null, step: 'ask', part: 0, freeUntil: 0 }));

/** the number of this very page; empty while developing, and then all of this is off */
const BUILD = typeof document === 'undefined' ? '' : (document.querySelector<HTMLMetaElement>('meta[name="build"]')?.content ?? '');
const REAL = /^[0-9a-f]{8,}$/.test(BUILD);
const EVERY = 10 * 60_000;
const FREE = 10 * 60_000;
/** which build this device has tried to get, and how often */
const TRIED = 'ndw-update-tried';

export const mustUpdate = (s = useUpdate.getState(), now = Date.now()) => !!s.next && now >= s.freeUntil;

/** What version.json says, or null when that cannot be. */
export function readLatest(raw: unknown): Latest | null {
  const r = raw as Partial<Latest> | null;
  if (!r || typeof r !== 'object' || typeof r.build !== 'string' || !/^[0-9a-f]{8,}$/.test(r.build)) return null;
  return { build: r.build, version: String(r.version ?? ''), title: String(r.title ?? ''), files: Number(r.files) || 0 };
}
async function fetchLatest(): Promise<Latest | null> {
  if (navigator.onLine === false) return null;
  const stop = new AbortController();
  const t = setTimeout(() => stop.abort(), 8000);
  try {
    const res = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store', signal: stop.signal });
    return res.ok ? readLatest(await res.json()) : null;
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

const worker = async () => (await navigator.serviceWorker?.getRegistration().catch(() => undefined)) ?? null;

let asking: Promise<void> | null = null;
/** Is there a newer version? */
export function checkForUpdate(): Promise<void> {
  if (!REAL || useUpdate.getState().step === 'busy') return Promise.resolve();
  asking ??= (async () => {
    const latest = await fetchLatest();
    if (!latest || useUpdate.getState().step === 'busy') return;
    const reg = await worker();
    if (latest.build === BUILD) {
      // this page is the newest: the files that were stored for it may take over right away
      useUpdate.setState({ next: null, step: 'ask' });
      forget();
      reg?.waiting?.postMessage('go');
    } else {
      useUpdate.setState((s) => ({ next: latest, step: tries(latest.build) ? 'late' : s.step === 'offline' ? 'ask' : s.step }));
      // fetch it in the background already, then the button has little left to do
      reg?.update().catch(() => undefined);
    }
  })().finally(() => (asking = null));
  return asking;
}

const tries = (build: string): number => {
  try {
    const t = JSON.parse(sessionStorage.getItem(TRIED) ?? 'null');
    return t?.build === build ? Number(t.n) || 0 : 0;
  } catch {
    return 0;
  }
};
const forget = () => {
  try {
    sessionStorage.removeItem(TRIED);
  } catch {
    /* no storage */
  }
};
/** After trying twice in vain nobody is kept from playing: the new version is not everywhere yet. */
export const mayPlayOn = (s = useUpdate.getState()) => s.step === 'offline' || (s.step === 'late' && !!s.next && tries(s.next.build) >= 2);
export const playOn = () => useUpdate.setState({ freeUntil: Date.now() + FREE, step: 'ask' });

const until = (ready: () => boolean, ms: number) =>
  new Promise<void>((r) => {
    const t0 = Date.now();
    const look = setInterval(() => {
      if (!ready() && Date.now() - t0 < ms) return;
      clearInterval(look);
      r();
    }, 80);
  });

/** Gets the new version and starts the game again with it. */
export async function updateNow() {
  if (useUpdate.getState().step === 'busy') return;
  useUpdate.setState({ step: 'busy', part: 0.04 });
  const latest = await fetchLatest();
  if (!latest) return useUpdate.setState({ step: 'offline' });
  try {
    sessionStorage.setItem(TRIED, JSON.stringify({ build: latest.build, n: tries(latest.build) + 1 }));
  } catch {
    /* no storage: then it is simply tried again */
  }
  try {
    await install(latest);
  } catch {
    /* the page itself always comes from the internet first, so starting again is enough */
  }
  useUpdate.setState({ part: 1 });
  location.reload();
}

async function install(latest: Latest) {
  const reg = await worker();
  if (!reg) return;
  await reg.update();
  const fresh = reg.waiting ?? reg.installing;
  if (!fresh) return;
  let counting = false;
  await until(() => {
    if (!counting && latest.files) {
      counting = true;
      void caches
        .open(`ndw-${latest.build}`)
        .then((c) => c.keys())
        .then((k) => useUpdate.setState((s) => ({ part: Math.max(s.part, Math.min(0.97, k.length / latest.files)) })))
        .finally(() => (counting = false));
    }
    return fresh.state !== 'installing';
  }, 45_000);
  if (fresh.state !== 'installed') return;
  let taken = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => (taken = true), { once: true });
  fresh.postMessage('go');
  await until(() => taken, 4000);
}

/** At the start, whenever somebody comes back to the game, when there is internet again, and every ten minutes. */
export function watchForUpdates(calm: () => boolean) {
  if (!REAL) return;
  void checkForUpdate();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) void checkForUpdate();
  });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) void checkForUpdate();
  });
  window.addEventListener('online', () => void checkForUpdate());
  setInterval(() => {
    if (!document.hidden && calm()) void checkForUpdate();
  }, EVERY);
}
