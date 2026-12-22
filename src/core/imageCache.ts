/**
 * Pictures the game renders for itself (cat portraits, room and jewel
 * thumbnails), kept in memory and — in the published game — on the device, so
 * they are only made once per version instead of at every start.
 */
import { APP_VERSION } from '../config/updates';

const MAX_STORED = 260;
const mem = new Map<string, string>();
const PREFIX = `${APP_VERSION}|`;
const store = 'img';
let db: IDBDatabase | null = null;

export const getImage = (key: string) => mem.get(key);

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
