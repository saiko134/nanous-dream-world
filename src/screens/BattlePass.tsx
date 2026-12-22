/**
 * Battle Pass teaser. Deliberately honest: no fake progress, rewards, dates
 * or purchases — just the promise. The data model for seasons, tiers,
 * starlight XP and challenges lives in src/config/battlepass.ts.
 */
import { useNav } from '../app/nav';
import { PASS_TEASER } from '../config/battlepass';
import { usePortrait } from '../cat/portraits';
import { Btn } from '../ui/components';
import { BackIcon } from '../ui/icons';
import { PassEmblem } from './PlayTab';
import { SkyBackdrop } from '../ui/Logo';

export function BattlePassScreen() {
  const pop = useNav((s) => s.pop);
  const sil = usePortrait({ skin: 'mystery' }, 'silhouette', 512);
  return (
    <div className="full-screen bp-screen">
      <SkyBackdrop night stars={60} clouds={false} />
      <header className="screen-head">
        <Btn round variant="lav" icon={<BackIcon />} sound="close" onClick={pop} ariaLabel="Back" />
        <span style={{ flex: 1 }} />
      </header>
      <div className="bp-body">
        <div className="bp-title">
          <PassEmblem size={64} />
          <h1>{PASS_TEASER.title}</h1>
          <span className="ribbon t-stroke-s">{PASS_TEASER.subtitle}</span>
        </div>
        <div className="bp-hero">
          <div className="bp-rays" />
          <div className="bp-moon" />
          {sil && <img className="bp-silhouette" src={sil} alt="A mysterious new skin" draggable={false} />}
          <span className="bp-q">?</span>
          {Array.from({ length: 14 }, (_, i) => (
            <i key={i} className="bp-star" style={{ left: `${(i * 37) % 100}%`, top: `${(i * 53) % 90}%`, animationDelay: `${(i % 7) * 0.4}s` }} />
          ))}
        </div>
        <div className="bp-soon-big">COMING SOON</div>
        <p className="bp-teaser">{PASS_TEASER.teaser}</p>
        <p className="bp-expl">{PASS_TEASER.explanation}</p>
      </div>
    </div>
  );
}
