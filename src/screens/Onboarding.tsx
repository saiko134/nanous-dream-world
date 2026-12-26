/** First launch: a short animated story of the cat and the dream world, then name + JOIN. */
import { useRef, useState } from 'react';
import { CatStage, type CatStageApi } from '../cat/CatStage';
import { MainLogo, SkyBackdrop } from '../ui/Logo';
import { Btn, burstAt } from '../ui/components';
import { useGame } from '../core/store';
import { useNav } from '../app/nav';
import { NAME_MAX, validateName } from '../core/names';
import { MOON_ON } from '../config/seasons';
import { sfx, haptic } from '../core/feedback';
import { HAS_BACKUP } from '../services/backup';
import { RestoreScreen } from './Backup';

const STORY = [
  { title: 'High above the clouds…', text: 'a little black cat called Dudley dreams up whole worlds.' },
  { title: 'Every dream needs a dreamer', text: 'Help Dudley fill cozy rooms, stock dreamy fridges and jump to the moon.' },
  { title: 'Make it yours', text: MOON_ON ? 'Dress up Dudley, and fill his moon all the way to 100%.' : 'Earn coins, dress up Dudley and climb the trophy board.' },
];

export function Onboarding() {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [joined, setJoined] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const api = useRef<CatStageApi | null>(null);
  const createProfile = useGame((s) => s.createProfile);
  const setPhase = useNav((s) => s.setPhase);
  const naming = step >= STORY.length;

  const next = () => {
    sfx('tap', { pitch: 1 + step * 0.08 });
    haptic('soft');
    const reactions = ['nod', 'happy', 'purr'] as const;
    api.current?.play(reactions[step % reactions.length]);
    setStep((s) => s + 1);
  };

  const join = () => {
    if (joined) return;
    const check = validateName(name);
    if (!check.ok) {
      setError(check.reason);
      sfx('error');
      haptic('medium');
      return;
    }
    const r = createProfile(name);
    if (!r.ok) {
      setError(r.reason ?? 'Please try another name.');
      return;
    }
    setJoined(true);
    sfx('unlock');
    haptic('success');
    api.current?.play('victory');
    burstAt(document.querySelector('.join-btn'), 22, 130);
    setTimeout(() => setPhase('hub'), 1300);
  };

  return (
    <div className="onboard">
      <SkyBackdrop />
      <div className="onboard-stage">
        <CatStage env="island" look={{ skin: 'original' }} onReady={(a) => (api.current = a)} />
      </div>
      <div className="onboard-logo">
        <MainLogo width={Math.min(250, window.innerWidth * 0.64)} />
      </div>

      {!naming ? (
        <div className="story-card" key={step} onClick={next}>
          <h2 className="t-stroke-s">{STORY[step].title}</h2>
          <p>{STORY[step].text}</p>
          <div className="story-dots">
            {STORY.map((_, i) => (
              <i key={i} className={i === step ? 'on' : ''} />
            ))}
          </div>
          <Btn variant="gold" size="l" block shine sound={null}>
            {step === STORY.length - 1 ? "Let's go!" : 'Next'}
          </Btn>
        </div>
      ) : (
        <form
          className={`join-card ${joined ? 'is-joined' : ''}`}
          onSubmit={(e) => {
            e.preventDefault();
            join();
          }}
        >
          <h2 className="t-stroke-s">What should we call you?</h2>
          <div className={`name-field ${error ? 'has-error' : ''}`}>
            <input
              value={name}
              maxLength={NAME_MAX}
              placeholder="Your name"
              autoComplete="off"
              autoCapitalize="words"
              spellCheck={false}
              enterKeyHint="go"
              onChange={(e) => {
                setName(e.target.value);
                setError(null);
              }}
              aria-label="Player name"
            />
            <span className="name-count">
              {name.trim().length}/{NAME_MAX}
            </span>
          </div>
          <p className={`join-hint ${error ? 'is-error' : ''}`}>{error ?? (HAS_BACKUP ? 'No email, no password. Your progress is saved by itself.' : 'No email, no password. Your progress is saved on this device.')}</p>
          <Btn variant="gold" size="l" block shine sound="select" onClick={() => undefined} className="join-btn" ariaLabel="Join">
            JOIN
          </Btn>
        </form>
      )}
      {HAS_BACKUP && !joined && (
        <button className="onboard-have" onClick={() => (sfx('open'), setRestoring(true))}>
          I already have a dream code
        </button>
      )}
      {restoring && <RestoreScreen onClose={() => setRestoring(false)} />}
    </div>
  );
}
