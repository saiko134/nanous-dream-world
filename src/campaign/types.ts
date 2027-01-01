/** "Als eerste thuis": the story of Dudley, his family and the light on the horizon. */
export type Kind = 'walk' | 'search' | 'pack' | 'quilt' | 'flight' | 'warm' | 'shards' | 'room' | 'climb' | 'listen' | 'colors';
export type When = 'now' | 'then' | 'dream';

export interface Chapter {
  nr: number;
  name: string;
  /** the colour of its patch, whose it is and what it is made of */
  color: string;
  of: string;
  cloth: string;
}
export interface Mission {
  nr: number;
  ch: number;
  kind: Kind;
  when: When;
  /** no jingles, no confetti, and a parcel waits for a lighter moment */
  quiet?: boolean;
  name: string;
  goal: string;
  task: string;
  before: string[];
  during: string[];
  after: string[];
  log: string;
}
export interface Anim {
  nr: number;
  /** the mission it belongs to */
  at: number;
  side: 'before' | 'after';
  /** a whole scene, or a painting that moves a little */
  big: boolean;
  sec: number;
  name: string;
  lines: string[];
}
/** something the story asks, the mission in which it comes up and the one that answers it */
export interface Question {
  q: string;
  at: number;
  end: number;
}

/** one line of a conversation, taken apart */
export interface Line {
  /** '' for what you see instead of hear */
  who: string;
  text: string;
}
export function readLine(raw: string): Line {
  const m = raw.match(/^([A-Z][A-Za-zë' ]{1,26}): (.+)$/);
  if (m) return { who: m[1], text: m[2] };
  return { who: '', text: raw.replace(/^\((.*)\)$/, '$1') };
}
