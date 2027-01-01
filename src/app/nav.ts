/**
 * UI navigation state (not persisted): which phase the app is in, the
 * selected hub tab, the stack of full-screen overlays and the running game.
 */
import { useRef } from 'react';
import { create } from 'zustand';
import type { GameId, LevelGameId } from '../config/games';
import type { CatLook } from '../cat/CatRig';
import type { BoardFilter, RankedEntry } from '../services/leaderboard';
import { rememberGame, useGame } from '../core/store';
import { holdJobs, setPlaying } from '../core/idle';
import type { RoomId } from '../config/home';
import { checkForUpdate, mustUpdate } from '../pwa/update';
import { markMoon } from '../core/moon';

/** the tabs of the hub, from left to right */
export const TAB = { play: 0, home: 1, locker: 2, shop: 3 } as const;
export const LAST_TAB = TAB.shop;

export type Overlay =
  /** the pass, opened on one of its tiers (none: wherever you are) */
  | { kind: 'battlepass'; tier?: number }
  /** the Dream Road, or straight to one page of its album */
  /** `open`: straight to the chest that waits, from the road or of the week */
  | { kind: 'road'; view?: 'road' | 'album' | 'missions'; page?: string; open?: 'road' | 'week' }
  /** chests that nobody opened yet */
  | { kind: 'chests' }
  /** the shelf with the boss plushies */
  | { kind: 'plushes'; pick?: string }
  /** the fireworks of New Year's Eve */
  | { kind: 'newyear' }
  /** the houses of other players, one of them from the inside, and who came to see you */
  | { kind: 'street' }
  | { kind: 'visit'; id: string; name: string }
  | { kind: 'guestbook' }
  /** one free turn a day */
  | { kind: 'wheel' }
  /** presents that wait to be opened */
  | { kind: 'collect'; /** only the ones for collecting, not those of the pass */ album?: boolean }
  /** the season's big announcement */
  | { kind: 'season' }
  /** decorate your own podium block */
  | { kind: 'podium' }
  | { kind: 'leaderboard' }
  /** Dudley's moon: how far you are on the way to 100%, and what it brings */
  | { kind: 'moon' }
  /** the great clock that everybody turns together */
  | { kind: 'clock' }
  /** a new rank: the night it is celebrated */
  | { kind: 'moonrise' }
  | { kind: 'profile' }
  /** somebody from the leaderboard; `filter` is the list their rank belongs to */
  | { kind: 'player'; entry: RankedEntry; filter: BoardFilter }
  | { kind: 'settings' }
  | { kind: 'updates' }
  /** the ticket with the dream code */
  | { kind: 'backup' }
  /** wake up a dream with its code */
  | { kind: 'restore' }
  | { kind: 'levels'; game: LevelGameId; focus?: number }
  /** Dudley's gallery with the paintings of Color Sort, opened at one of them */
  | { kind: 'paintings'; focus?: number }
  /** the story; `go`: straight into the next mission instead of the quilt */
  | { kind: 'campaign'; go?: boolean };


export interface GameSession {
  game: GameId;
  /** always 0 in the endless game */
  level: number;
  /** changes on every (re)start so the game screen remounts cleanly */
  key: number;
}

export type Phase = 'splash' | 'intro' | 'hub';

interface NavState {
  phase: Phase;
  tab: number;
  /** the room of Dudley's house somebody asked for (the HOME tab picks it up) */
  visit: RoomId | null;
  /** something from the cupboard that he may put down there */
  carry: string | null;
  /** something seen in another house: the furniture shop opens at it */
  wantShop: string | null;
  overlays: Overlay[];
  session: GameSession | null;
  setPhase(p: Phase): void;
  setTab(t: number): void;
  goHome(room?: RoomId, carry?: string): void;
  push(o: Overlay): void;
  pop(): void;
  closeAll(): void;
  startGame(game: GameId, level?: number): void;
  endGame(): void;
}

let sessionKey = 1;

export const useNav = create<NavState>()((set, get) => ({
  phase: 'splash',
  tab: TAB.play,
  visit: null,
  carry: null,
  wantShop: null,
  overlays: [],
  session: null,
  setPhase: (phase) => set({ phase }),
  setTab: (tab) => {
    holdJobs();
    set({ tab: Math.max(0, Math.min(LAST_TAB, tab)) });
  },
  goHome: (room, carry) => {
    holdJobs();
    set({ tab: TAB.home, visit: room ?? null, carry: carry ?? null });
  },
  push: (o) => {
    holdJobs();
    set({ overlays: [...get().overlays, o] });
  },
  pop: () => {
    holdJobs(160);
    set({ overlays: get().overlays.slice(0, -1) });
  },
  closeAll: () => set({ overlays: [] }),
  startGame: (game, level = 0) => {
    // a newer version comes first: the screen for it appears as soon as nothing else is open
    if (mustUpdate()) {
      get().closeAll();
      return get().endGame();
    }
    // ask again for every game, without waiting for the answer
    void checkForUpdate();
    setPlaying(true);
    // the results show how much fuller this game made the moon
    markMoon();
    rememberGame(game);
    set({ session: { game, level, key: sessionKey++ } });
  },
  endGame: () => {
    set({ session: null });
    holdJobs();
    setPlaying(false);
  },
}));

/** Overlays that float above the hub; every other one covers it completely. */
export const isFloating = (o: Overlay) => o.kind === 'settings' || o.kind === 'updates' || o.kind === 'backup' || o.kind === 'collect';

/** The PLAY tab is in full view: only then its little animations need to run. */
export const playTabLive = () => {
  const s = useNav.getState();
  return s.phase === 'hub' && s.tab === TAB.play && !s.session && !s.overlays.length;
};

/** The player's currently equipped look (skin + accessories). */
/**
 * For the menu, which stays in its place behind a game: whatever changes while you play is
 * only drawn there when you are back. (Every single thing that was put away used to redraw it.)
 */
export function useMenu<T>(pick: (s: ReturnType<typeof useGame.getState>) => T): T {
  const playing = useNav((s) => !!s.session);
  const kept = useRef<{ v: T } | null>(null);
  const v = useGame((s) => (playing && kept.current ? kept.current.v : pick(s)));
  kept.current = { v };
  return v;
}

export function usePlayerLook(): CatLook {
  const skin = useGame((s) => s.equippedSkin);
  const equipped = useGame((s) => s.equipped);
  return { skin, accessories: equipped };
}
