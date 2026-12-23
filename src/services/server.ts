/**
 * The connection with the server (Supabase), shared by the leaderboard and the
 * backups. It is only there in builds that are configured for it, never in the
 * sandbox, and the library is fetched when it is first needed.
 */
import { SANDBOX } from '../core/store';

const env = import.meta.env;
export const ONLINE = !SANDBOX && env.VITE_LEADERBOARD_MODE === 'online' && !!env.VITE_SUPABASE_URL && !!env.VITE_SUPABASE_ANON_KEY;

/** the player this device plays as; not always its own account, see player_of() in setup.sql */
const PLAYER = 'ndw-player';

let client: Promise<any> | null = null;
let signingIn: Promise<string> | null = null;

export function server(): Promise<any> {
  client ??= import('@supabase/supabase-js')
    .then(({ createClient }) => createClient(env.VITE_SUPABASE_URL!, env.VITE_SUPABASE_ANON_KEY!, { auth: { persistSession: true, storageKey: 'ndw-auth' } }))
    .catch((e) => {
      client = null; // no internet: the next time it may work
      throw e;
    });
  return client;
}

/** This device's account on the server; made once, for players with a name. */
export function signIn(): Promise<string> {
  signingIn ??= (async () => {
    const c = await server();
    const { data } = await c.auth.getSession();
    if (data.session) return data.session.user.id as string;
    const made = await c.auth.signInAnonymously();
    if (made.error) throw made.error;
    return made.data.user.id as string;
  })().catch((e) => {
    signingIn = null;
    throw e;
  });
  return signingIn;
}

/** Forgets the account, so whoever plays here next is somebody new. */
export async function signOut() {
  const c = await server();
  await c.auth.signOut({ scope: 'local' }).catch(() => undefined);
  signingIn = null;
  setPlayer(null);
}

/** Calls one of the functions of setup.sql, signed in. */
export async function call<T extends { player?: string }>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  await signIn();
  const { data, error } = await (await server()).rpc(fn, args);
  if (error) throw error;
  if (data?.player) setPlayer(data.player);
  return data as T;
}

function setPlayer(id: string | null) {
  try {
    if (id) localStorage.setItem(PLAYER, id);
    else localStorage.removeItem(PLAYER);
  } catch {
    /* ignore */
  }
}
/** Who you are on the leaderboard. */
export async function playerId(): Promise<string> {
  const own = await signIn();
  try {
    return localStorage.getItem(PLAYER) ?? own;
  } catch {
    return own;
  }
}
