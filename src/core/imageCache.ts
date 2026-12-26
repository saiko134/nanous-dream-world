/**
 * The game's own pictures (cat portraits, room and level thumbnails).
 *
 * Most come along ready-made (public/pics, made by scripts/bake-pics.mjs), so a
 * phone only has to show them. The rest — Dudley in your own combination of
 * things, level pictures — is drawn on the spot and kept in memory and, in the
 * published game, on the device.
 */
import { BUILD_VERSION } from '../config/updates';
import { PICS } from './pics';

const MAX_STORED = 260;
const mem = new Map<string, string>();
const PREFIX = `${BUILD_VERSION}|`;
const store = 'img';
let db: IDBDatabase | null = null;

/** ready-made pictures that could not be fetched (first visit without internet) */
const lost = new Set<string>();
const DRAW = import.meta.env.DEV && typeof window !== 'undefined' && /[?&]bake\b/.test(window.location.search);
const FOLDER = `${import.meta.env.BASE_URL}pics/`;

/** one ready-made cat picture serves every size, so the size at the end does not count */
const bakedKey = (key: string) => (/^(cat|item|acc)\|/.test(key) ? key.slice(0, key.lastIndexOf('|')) : key);

function baked(key: string): string | undefined {
  const k = bakedKey(key);
  // (a painting is only ever painted for its own picture: the frames for his house are made with what is there)
  const file = (DRAW && !k.startsWith('art|')) || lost.has(k) ? undefined : (PICS.pics as Record<string, string>)[k];
  return file && `${FOLDER}${file}.webp`;
}

export const getImage = (key: string) => mem.get(key) ?? baked(key);

/** Does the ready-made picture arrive? If not, forget it: `redraw` can then make one itself. */
export function checkImage(url: string, key: string, redraw: () => void) {
  if (!url.startsWith(FOLDER)) return;
  const im = new Image();
  im.onerror = () => {
    lost.add(bakedKey(key));
    redraw();
  };
  im.src = url;
}

export function putImage(key: string, url: string) {
  mem.set(key, url);
  if (!db || mem.size > MAX_STORED) return;
  try {
    db.transaction(store, 'readwrite').objectStore(store).put(url, PREFIX + key);
  } catch {
    /* storage full or closed: the picture simply stays in memory */
  }
}

/** Loads the stored pictures; never fails and never waits long. */
export const imagesReady: Promise<void> =
  import.meta.env.PROD && typeof indexedDB !== 'undefined'
    ? Promise.race([load().catch(() => undefined), new Promise<void>((r) => setTimeout(r, 900))])
    : Promise.resolve();

function load(): Promise<void> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('ndw-images', 1);
    open.onupgradeneeded = () => open.result.createObjectStore(store);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      db = open.result;
      const os = db.transaction(store, 'readwrite').objectStore(store);
      const keys = os.getAllKeys();
      const values = os.getAll();
      values.onerror = () => reject(values.error);
      values.onsuccess = () => {
        keys.result.forEach((k, i) => {
          const key = String(k);
          if (!key.startsWith(PREFIX)) os.delete(k); // made by an older version
          else if (!mem.has(key.slice(PREFIX.length))) mem.set(key.slice(PREFIX.length), values.result[i] as string);
        });
        resolve();
      };
    };
  });
}
