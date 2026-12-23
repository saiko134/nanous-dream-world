/**
 * Where the backups are kept. Two of them, with the same rules:
 *  - on the server (see save_backup and open_backup in supabase/setup.sql);
 *  - in the sandbox: in this browser only, so everything can be tried out
 *    without a server. Two sandbox tabs behave like two devices.
 */
import { SANDBOX, type SavedDream } from '../core/store';
import { uuid } from '../core/util';
import { ONLINE, call, signOut } from './server';

/** moved: played on another device · code: that is not the code of this dream · unknown: no dream has it · wait: too many wrong ones */
export type Refusal = 'moved' | 'code' | 'unknown' | 'wait';
export type SaveReply = { ok: true } | { ok: false; reason: Refusal };
export type OpenReply = { ok: true; dream: string; here: boolean; savedAt: number; save?: SavedDream } | { ok: false; reason: Refusal };

export interface Vault {
  save(p: { dream: string; code: string; save: SavedDream; take?: boolean }): Promise<SaveReply>;
  /** check: is it still here? · look: what is in it? · take: wake it up on this device */
  open(code: string, how: 'check' | 'look' | 'take'): Promise<OpenReply>;
  /** off the leaderboard, and a new account for whoever plays here next */
  leave(): Promise<void>;
}

const serverVault: Vault = {
  save: (p) => call<any>('save_backup', { payload: p }),
  async open(code, how) {
    const r = await call<any>('open_backup', { code, how });
    return r.ok ? { ok: true, dream: r.dream, here: r.here, savedAt: Date.parse(r.saved_at) || Date.now(), save: r.save } : r;
  },
  async leave() {
    await call('leave_board');
    await signOut();
  },
};

/** The same rules without a server; `device` tells the devices apart. */
export function localVault(store: Pick<Storage, 'getItem' | 'setItem'>, device: () => string, delay = 0): Vault {
  interface Kept {
    dream: string;
    code: string;
    device: string;
    savedAt: number;
    save: SavedDream;
  }
  const KEY = 'ndw-sandbox-vault';
  const read = (): Kept[] => JSON.parse(store.getItem(KEY) ?? '[]');
  const write = (list: Kept[]) => store.setItem(KEY, JSON.stringify(list.slice(-8)));
  const pause = () => new Promise((r) => setTimeout(r, delay));
  return {
    async save(p) {
      await pause();
      const all = read();
      const had = all.find((k) => k.dream === p.dream);
      if (had && had.device !== device()) {
        if (had.code !== p.code) return { ok: false, reason: 'code' };
        if (!p.take) return { ok: false, reason: 'moved' };
      }
      write([...all.filter((k) => k !== had), { dream: p.dream, code: p.code, device: device(), savedAt: Date.now(), save: p.save }]);
      return { ok: true };
    },
    async open(code, how) {
      await pause();
      const all = read();
      const had = all.find((k) => k.code === code);
      if (!had) return { ok: false, reason: 'unknown' };
      const reply: OpenReply = { ok: true, dream: had.dream, here: had.device === device(), savedAt: had.savedAt, save: how === 'check' ? undefined : had.save };
      if (how === 'take') {
        had.device = device();
        write(all);
      }
      return reply;
    },
    leave: pause as () => Promise<void>,
  };
}

function sandboxDevice(): string {
  const KEY = 'ndw-sandbox-device';
  let id = sessionStorage.getItem(KEY);
  if (!id) sessionStorage.setItem(KEY, (id = uuid()));
  return id;
}

/** null: this build has no backups */
export const vault: Vault | null = ONLINE ? serverVault : SANDBOX ? localVault(localStorage, sandboxDevice, 450) : null;
