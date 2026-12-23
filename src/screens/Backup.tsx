/**
 * The backup of your dream: the ticket with its code (Settings), waking a
 * dream up with a code (Settings and the very first screen), and the question
 * that appears when it was played on another device in the meantime.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useNav, usePlayerLook } from '../app/nav';
import { SKIN_MAP } from '../config/cosmetics';
import { usePortrait } from '../cat/portraits';
import { CODE_LENGTH, isCode, readCode, showCode } from '../core/dreamCode';
import { haptic, sfx } from '../core/feedback';
import { exportSave, useGame } from '../core/store';
import { formatNumber, isTouchDevice } from '../core/util';
import { CODE_SEEN, backupNow, cardOfDream, findDream, keepThisOne, useBackup, wakeDream, type DreamCard, type Found, type Trouble } from '../services/backup';
import { Btn, CatAvatar, Modal } from '../ui/components';
import { confetti } from '../ui/confetti';
import { BackIcon, CheckIcon, CloudIcon, CoinIcon, LockIcon, TrophyIcon } from '../ui/icons';
import { SkyBackdrop, SleepyCloud } from '../ui/Logo';
import { ticketPhoto } from '../ui/ticketPhoto';
import { toast } from '../ui/toast';

/** "just now", "12 min ago", "today 16:20", "Dec 23" */
export function agoText(at: number, now = Date.now()): string {
  const min = Math.floor((now - at) / 60_000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min} min ago`;
  const d = new Date(at);
  const clock = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  if (d.toDateString() === new Date(now).toDateString()) return `today ${clock}`;
  if (d.toDateString() === new Date(now - 86_400_000).toDateString()) return `yesterday ${clock}`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

const TROUBLE: Record<Trouble, string> = {
  unknown: 'No dream has this code. Check it letter by letter.',
  wait: 'That was a lot of wrong codes. Take a break, and try again in an hour.',
  offline: 'There is no internet right now. Try again when you are back online.',
  newer: 'This dream comes from a newer version of the game. Close the game, open it again, and try once more.',
  broken: 'Something is wrong with this dream. Try again in a minute.',
  unsaved: 'The dream that is here now could not be saved, so it stays. Try again in a minute.',
  moved: 'Something went wrong. Try again in a minute.',
  code: 'Something went wrong. Try again in a minute.',
};

/* ---------------- how safe is it? ---------------- */

export function useBackupStatus(): { text: string; safe: boolean } {
  const { savedAt, state } = useBackup();
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 30_000);
    return () => clearInterval(t);
  }, []);
  if (state === 'busy') return { text: 'Saving…', safe: savedAt > 0 };
  if (state === 'failed') return { text: savedAt ? `Waiting for internet. Last saved ${agoText(savedAt)}` : 'Waiting for internet', safe: false };
  return savedAt ? { text: `Everything is saved, ${agoText(savedAt)}`, safe: true } : { text: 'Not saved yet', safe: false };
}

/* ---------------- the ticket ---------------- */

export function BackupScreen() {
  const pop = useNav((s) => s.pop);
  const push = useNav((s) => s.push);
  const look = usePlayerLook();
  const s = useGame();
  const code = useBackup((b) => b.code);
  const status = useBackupStatus();
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!useGame.getState().flags[CODE_SEEN]) useGame.getState().setFlag(CODE_SEEN);
    void backupNow();
  }, []);
  if (!code || !s.profile) return null;
  const me = cardOfDream({ version: 0, state: s })!;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(showCode(code));
      sfx('stamp');
      haptic('success');
      toast('Code copied');
    } catch {
      sfx('error');
      toast('Copying is not allowed here. Write it down instead.');
    }
  };
  const photo = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const file = new File([await ticketPhoto(code, me.name, look)], 'duddley-dream-code.png', { type: 'image/png' });
      if (isTouchDevice() && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
      else {
        const url = URL.createObjectURL(file);
        const a = document.createElement('a');
        a.href = url;
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
        toast('Picture saved');
      }
    } catch (e) {
      // closing the share sheet is not a mistake
      if ((e as Error)?.name !== 'AbortError') toast('That did not work. Take a screenshot instead.');
    }
    setBusy(false);
  };

  return (
    <Modal title="Dream code" onClose={pop} className="bk-modal">
      <div className="bk-ticket">
        <i className="bk-stars" />
        <div className="bk-who">
          <CatAvatar look={look} size={92} kind="full" ring={false} />
          <span>
            <small>The dream of</small>
            <b className="t-stroke">{me.name}</b>
            <Facts card={me} />
          </span>
        </div>
        <div className="bk-code" aria-label={`Dream code ${showCode(code)}`}>
          {code.match(/.{4}/g)!.map((part, i) => (
            <span key={i}>{part}</span>
          ))}
        </div>
      </div>
      <p className={`bk-status ${status.safe ? 'is-safe' : ''}`}>
        {status.safe ? <CheckIcon /> : <CloudIcon />}
        {status.text}
      </p>
      <div className="bk-btns">
        <Btn variant="cream" sound={null} onClick={copy}>
          Copy
        </Btn>
        <Btn variant="gold" shine onClick={photo}>
          {busy ? 'One moment…' : 'Save as picture'}
        </Btn>
      </div>
      <p className="bk-text">
        <b>New phone, or lost everything?</b> Type this code there, and your levels, coins, outfits and Duddley&apos;s house are back.
      </p>
      <p className="bk-text is-secret">
        <LockIcon />
        <span>Keep it to yourself: whoever has the code has your dream.</span>
      </p>
      <button className="bk-link" onClick={() => (sfx('tap'), push({ kind: 'restore' }))}>
        I have a code from another device
      </button>
    </Modal>
  );
}

function Facts({ card }: { card: DreamCard }) {
  return (
    <span className="bk-facts">
      <span>
        <TrophyIcon />
        {formatNumber(card.trophies)}
      </span>
      <span>
        <CoinIcon />
        {formatNumber(card.coins)}
      </span>
      <span>
        {card.levels} {card.levels === 1 ? 'level' : 'levels'}
      </span>
    </span>
  );
}

function DreamRow({ card, title, note, children }: { card: DreamCard; title: string; note: ReactNode; children?: ReactNode }) {
  return (
    <div className="bk-dream">
      <CatAvatar look={card} size={70} rarity={SKIN_MAP[card.skin].rarity} kind="head" />
      <span className="bk-dream-text">
        <small>{title}</small>
        <b>{card.name}</b>
        <small>{note}</small>
      </span>
      {children}
      <Facts card={card} />
    </div>
  );
}

/* ---------------- waking one up ---------------- */

/** Full screen, from Settings and from the very first screen. */
export function RestoreScreen({ onClose }: { onClose: () => void }) {
  const [text, setText] = useState('');
  const [state, setState] = useState<'typing' | 'looking' | 'found' | 'waking' | 'awake'>('typing');
  const [trouble, setTrouble] = useState<string | null>(null);
  const [found, setFound] = useState<Extract<Found, { ok: true }> | null>(null);
  const asleep = usePortrait({ skin: 'original' }, 'sleep', 384);
  const input = useRef<HTMLInputElement>(null);
  const here = useGame((s) => s.profile);
  const hereCode = useBackup((b) => b.code);
  const code = readCode(text);
  // somebody who has only just started has nothing to lose
  const [mine] = useState(() => (here ? cardOfDream(exportSave()) : null));
  const makesRoom = mine && (mine.levels > 0 || mine.trophies > 0) ? mine : null;

  const fail = (why: Trouble) => {
    setTrouble(TROUBLE[why]);
    sfx('error');
    haptic('medium');
  };
  const look = async () => {
    if (state !== 'typing') return;
    if (!isCode(code)) {
      setTrouble(`A dream code has ${CODE_LENGTH} letters and numbers. You have ${code.length}.`);
      sfx('error');
      return;
    }
    input.current?.blur();
    setState('looking');
    const r = await findDream(code);
    if (!r.ok) {
      setState('typing');
      return fail(r.reason);
    }
    if (r.same) {
      setState('typing');
      setTrouble('This is the dream you are playing right now.');
      return;
    }
    setFound(r);
    setState('found');
    sfx('milestone');
    haptic('success');
  };
  const wake = async () => {
    if (state !== 'found') return;
    setState('waking');
    const r = await wakeDream(code);
    if (!r.ok) {
      setState('found');
      return fail(r.reason);
    }
    setState('awake');
    sfx('unlock');
    haptic('success');
    confetti(70);
    setTimeout(() => {
      const nav = useNav.getState();
      nav.closeAll();
      nav.setTab(0);
      nav.setPhase('hub');
      toast(`Welcome back, ${useGame.getState().profile?.name}!`);
    }, 1900);
  };

  const cat = state === 'found' || state === 'waking' || state === 'awake' ? found : null;
  // like the windows it can be opened from, next to the app: otherwise those would lie on top of it
  return createPortal(
    <div className="full-screen bk-restore" role="dialog" aria-modal="true" aria-label="Wake up a dream">
      <SkyBackdrop night />
      <header className="screen-head">
        {state === 'awake' ? <span style={{ width: 46 }} /> : <Btn round variant="lav" icon={<BackIcon />} sound="close" onClick={onClose} ariaLabel="Back" />}
        <h1 className="t-stroke">{state === 'awake' ? 'Welcome back!' : 'Wake up a dream'}</h1>
        <span style={{ width: 46 }} />
      </header>
      <div className={`bk-stage is-${state}`} aria-hidden>
        <i className="ug-rays" />
        {cat ? (
          <span className="bk-found-cat" key="found">
            <CatAvatar look={cat.card} size={230} kind="full" ring={false} />
          </span>
        ) : (
          <span className="bk-sleeper" key="asleep">
            {asleep && <img src={asleep} alt="" draggable={false} />}
            <span className="bk-zzz">
              <i>z</i>
              <i>z</i>
              <i>z</i>
            </span>
          </span>
        )}
        <span className="bk-cloud">
          <SleepyCloud />
        </span>
      </div>
      {cat ? (
        <div className="ug-card bk-card">
          <h2>{cat.card.name}</h2>
          <Facts card={cat.card} />
          <p>{state === 'awake' ? 'Everything is back where it was.' : `Last played ${agoText(cat.savedAt)}. Is this your dream?`}</p>
          {state !== 'awake' && makesRoom && here && hereCode && (
            <p className="bk-room">
              The dream that is here now ({makesRoom.name}, {makesRoom.levels} {makesRoom.levels === 1 ? 'level' : 'levels'}) makes room for it. You can bring that one back with its own code:{' '}
              <b>{showCode(hereCode)}</b>
            </p>
          )}
          {trouble && <p className="bk-trouble">{trouble}</p>}
          {state !== 'awake' && (
            <>
              <Btn variant="gold" size="l" block shine sound="select" onClick={wake}>
                {state === 'waking' ? 'Waking him up…' : 'YES, WAKE HIM UP'}
              </Btn>
              {state === 'found' && (
                <button
                  className="ug-later"
                  onClick={() => {
                    sfx('close');
                    setTrouble(null);
                    setFound(null);
                    setState('typing');
                  }}
                >
                  No, another code
                </button>
              )}
            </>
          )}
        </div>
      ) : (
        <form
          className="ug-card bk-card"
          onSubmit={(e) => {
            e.preventDefault();
            void look();
          }}
        >
          <h2>What is your dream code?</h2>
          <div className={`name-field bk-field ${trouble ? 'has-error' : ''}`} key={trouble ?? 'fine'}>
            <input
              ref={input}
              value={showCode(code)}
              placeholder="XXXX-XXXX-XXXX"
              autoComplete="off"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="go"
              aria-label="Dream code"
              onChange={(e) => {
                setText(e.target.value);
                setTrouble(null);
              }}
            />
          </div>
          <p className={trouble ? 'bk-trouble' : undefined}>{trouble ?? 'You find it on your other device: Settings, then Dream code. Or between your photos, if you saved the picture.'}</p>
          <Btn variant="gold" size="l" block shine={isCode(code)} sound="select" onClick={() => undefined} ariaLabel="Find my dream">
            {state === 'looking' ? 'Looking…' : 'FIND MY DREAM'}
          </Btn>
        </form>
      )}
    </div>,
    document.body,
  );
}

/* ---------------- it was played somewhere else ---------------- */

export function MovedGate() {
  const moved = useBackup((b) => b.moved);
  const code = useBackup((b) => b.code);
  const [busy, setBusy] = useState<'there' | 'here' | null>(null);
  const [trouble, setTrouble] = useState<Trouble | null>(null);
  const [mine] = useState(() => cardOfDream(exportSave()));
  useEffect(() => {
    sfx('milestone');
    haptic('medium');
  }, []);
  if (!moved || !code || !mine) return null;

  const choose = async (which: 'there' | 'here') => {
    if (busy) return;
    setBusy(which);
    setTrouble(null);
    const r = which === 'there' ? await wakeDream(code) : { ok: await keepThisOne(), reason: 'offline' as const };
    setBusy(null);
    if (r.ok) {
      sfx('unlock');
      haptic('success');
      toast('Duddley is back here!');
    } else {
      setTrouble(r.reason);
      sfx('error');
    }
  };
  return (
    <div className="full-screen ug-screen bk-moved" role="dialog" aria-modal="true" aria-label="Played on another device">
      <SkyBackdrop night />
      <div className="ug-stage" aria-hidden>
        <i className="ug-rays" />
        <span className={`ug-cat ${busy ? 'is-busy' : ''}`}>
          <CatAvatar look={moved.card} size={210} kind="full" ring={false} />
        </span>
        <i className="ug-cloud" />
      </div>
      <div className="ug-card">
        <h1 className="t-stroke">{moved.both ? 'Two dreams!' : 'Duddley was away'}</h1>
        {moved.both ? (
          <>
            <p>You played on this device and on another one. Which one do you want to go on with? The other one makes room.</p>
            <DreamRow card={moved.card} title="Other device" note={`Saved ${agoText(moved.savedAt)}`}>
              <Btn size="s" variant="gold" sound="select" onClick={() => void choose('there')}>
                {busy === 'there' ? '…' : 'This one'}
              </Btn>
            </DreamRow>
            <DreamRow card={mine} title="This device" note="Not saved yet">
              <Btn size="s" variant="lav" sound="select" onClick={() => void choose('here')}>
                {busy === 'here' ? '…' : 'This one'}
              </Btn>
            </DreamRow>
          </>
        ) : (
          <>
            <p>You played on another device, {agoText(moved.savedAt)}. Go on here, right where you stopped?</p>
            <Btn variant="gold" size="l" shine block sound="select" onClick={() => void choose('there')}>
              {busy ? 'Fetching him…' : 'GO ON HERE'}
            </Btn>
          </>
        )}
        {trouble && (
          <>
            <p className="bk-trouble">{TROUBLE[trouble]}</p>
            <button className="ug-later" onClick={() => (sfx('close'), useBackup.setState({ moved: null }))}>
              Play for now
            </button>
          </>
        )}
      </div>
    </div>
  );
}
