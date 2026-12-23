/**
 * The hint button of the puzzle games: 250 coins for a look over Duddley's
 * shoulder. A card asks first, so nobody ever pays by accident, and when there
 * is nothing to show it says why and costs nothing.
 */
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Btn } from '../../ui/components';
import { BulbIcon, CoinIcon } from '../../ui/icons';
import { useGame } from '../../core/store';
import { usePlayerLook } from '../../app/nav';
import { usePortrait } from '../../cat/portraits';
import { HINT_PRICE } from '../../config/rewards';
import { haptic, sfx } from '../../core/feedback';

export interface HintProps {
  /** a hint is showing: true, or how many steps it still shows */
  on: boolean | number;
  /** what you get for it in this game */
  text: string;
  /** gives the hint; a text says why there is none right now */
  ask: () => string | null;
  /** the card opens or closes: the game waits meanwhile */
  hold?: (open: boolean) => void;
  disabled?: boolean;
  className?: string;
  size?: 's' | 'm';
}

export function HintButton({ on, text, ask, hold, disabled, className = '', size = 'm' }: HintProps) {
  const [open, setOpen] = useState(false);
  const [paid, setPaid] = useState(0);
  const poor = useGame((s) => s.coins < HINT_PRICE);
  const show = (v: boolean) => {
    setOpen(v);
    hold?.(v);
  };
  return (
    <div className={`hint-btn ${on ? 'on' : ''} ${className}`}>
      <Btn
        variant="gold"
        round
        size={size}
        icon={<BulbIcon lit={!!on} />}
        disabled={disabled}
        ariaLabel={on ? 'Hint is showing' : `Buy a hint for ${HINT_PRICE} coins`}
        sound={null}
        onClick={() => {
          // one that is showing already only waves once more
          if (on) {
            ask();
            sfx('tick');
          } else show(true);
        }}
      />
      <span className={`hint-tag ${poor && !on ? 'poor' : ''}`}>
        {on ? (
          typeof on === 'number' ? (
            <b key={on}>{on} to go</b>
          ) : (
            <b>Look!</b>
          )
        ) : (
          <>
            <CoinIcon size={13} />
            <b>{HINT_PRICE}</b>
          </>
        )}
      </span>
      {paid > 0 && (
        <span className="hint-paid" key={paid} aria-hidden>
          −{HINT_PRICE}
        </span>
      )}
      {open && <HintCard text={text} ask={ask} onPaid={() => setPaid((n) => n + 1)} onClose={() => show(false)} />}
    </div>
  );
}

function HintCard({ text, ask, onPaid, onClose }: { text: string; ask: () => string | null; onPaid: () => void; onClose: () => void }) {
  const coins = useGame((s) => s.coins);
  const buyHint = useGame((s) => s.buyHint);
  const head = usePortrait(usePlayerLook(), 'head', 256);
  const [why, setWhy] = useState<string | null>(null);
  const done = useRef(false);
  const short = HINT_PRICE - coins;
  useEffect(() => {
    sfx('open');
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const close = () => {
    sfx('close');
    onClose();
  };
  const buy = () => {
    if (done.current || short > 0) return;
    // first the hint, then the coins: nothing to show costs nothing
    const no = ask();
    if (no) {
      setWhy(no);
      sfx('tap');
      return;
    }
    done.current = true;
    buyHint(HINT_PRICE);
    sfx('coin');
    haptic('success');
    onPaid();
    onClose();
  };
  return createPortal(
    <div className="scrim hint-scrim" onPointerDown={(e) => e.target === e.currentTarget && close()}>
      <div className="hint-card" role="dialog" aria-modal="true" aria-label="Hint">
        <div className="hint-head">
          <i className="hint-rays" />
          {head && <img src={head} alt="" draggable={false} />}
          <span className="hint-bulb">
            <BulbIcon lit />
          </span>
        </div>
        <h3>{why ? 'Not just yet!' : short > 0 ? 'Almost enough coins' : 'Shall I show you?'}</h3>
        <p>{why ?? text}</p>
        {why ? (
          <Btn variant="gold" block onClick={onClose} sound="close">
            OK
          </Btn>
        ) : short > 0 ? (
          <>
            <p className="hint-short">
              <CoinIcon size={18} />
              <span>
                You need <b>{short.toLocaleString('en-US')}</b> more. Every level you finish pays coins!
              </span>
            </p>
            <Btn variant="cream" block onClick={onClose} sound="close">
              I will find it myself
            </Btn>
          </>
        ) : (
          <>
            <Btn variant="gold" size="l" block shine onClick={buy} sound={null}>
              <span className="hint-price">
                SHOW ME
                <i>
                  <CoinIcon size={22} />
                  {HINT_PRICE}
                </i>
              </span>
            </Btn>
            <div className="hint-foot">
              <span>
                You have <CoinIcon size={14} /> <b>{coins.toLocaleString('en-US')}</b>
              </span>
              <button onClick={close}>No thanks</button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}
