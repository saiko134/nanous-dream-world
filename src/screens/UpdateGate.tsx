/** Stands in front of the whole game while there is a newer version: update first, then play on. */
import { useEffect, useState } from 'react';
import { usePlayerLook } from '../app/nav';
import { haptic, sfx } from '../core/feedback';
import { mayPlayOn, playOn, updateNow, useUpdate } from '../pwa/update';
import { Btn, CatAvatar } from '../ui/components';
import { MainLogo, SkyBackdrop } from '../ui/Logo';

export function UpdateGate() {
  const { next, step, part } = useUpdate();
  const look = usePlayerLook();
  const [title] = useState(() => (next ? [next.version && `Version ${next.version}`, next.title].filter(Boolean).join(' · ') : ''));
  useEffect(() => {
    sfx('milestone');
    haptic('medium');
  }, []);
  const busy = step === 'busy';
  return (
    <div className="full-screen ug-screen" role="dialog" aria-modal="true" aria-label="Update">
      <SkyBackdrop night />
      <MainLogo width={190} />
      <div className="ug-stage" aria-hidden>
        <i className="ug-rays" />
        <span className={`ug-cat ${busy ? 'is-busy' : ''}`}>
          <CatAvatar look={look} size={210} kind="full" ring={false} />
        </span>
        <i className="ug-cloud" />
      </div>
      <div className="ug-card">
        <h1 className="t-stroke">{busy ? 'Unpacking…' : 'Something new is here!'}</h1>
        {title && <b className="ug-version">{title}</b>}
        {busy ? (
          <>
            <span className="ug-bar" role="progressbar" aria-valuenow={Math.round(part * 100)}>
              <i style={{ transform: `scaleX(${part})` }} />
            </span>
            <p>Duddley carries everything in. The game starts again by itself.</p>
          </>
        ) : (
          <>
            <p>{step === 'late' ? 'The new version is on its way to you, but not quite here. Try again in a minute.' : step === 'offline' ? 'There is no internet right now. Try again when you are back online.' : 'Update first, then play on. It only takes a moment, and everything you have stays yours.'}</p>
            <Btn variant="gold" size="l" shine block sound="select" onClick={() => void updateNow()}>
              {step === 'ask' ? 'UPDATE NOW' : 'TRY AGAIN'}
            </Btn>
            {mayPlayOn() && (
              <button className="ug-later" onClick={() => (sfx('close'), playOn())}>
                Play for now
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
