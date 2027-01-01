/** The logbook: what was written down, what is still unknown, and everything to see once more. */
import { useState } from 'react';
import { sfx } from '../core/feedback';
import { useGame } from '../core/store';
import { BackIcon, PlayIcon } from '../ui/icons';
import { ANIMS, CHAPTERS, MISSIONS, QUESTIONS, SONG } from './data';
import type { Who } from './actors';
import { Face } from './faces';
import { SPEAKERS } from './look';

const TABS = [
  ['log', 'Bladzijden'],
  ['ask', 'Vragen'],
  ['film', 'Beelden'],
  ['who', 'Wie is wie'],
  ['song', 'Het lied'],
] as const;
/** who is who, from the mission in which you meet them */
const WHO: [string, number, string, string][] = [
  ['Dudley', 1, 'dudley', 'Een zwarte kat die slaapkamers droomt. Zegt dat alles leeg is.'],
  ['Bobijn', 3, 'bobijn', 'Een oude mot. Woont in de derde vouw van links.'],
  ['De Stilte', 5, 'stil', 'De mist met een stem. Nooit boos.'],
  ['Ambrose', 6, 'ambrose', 'De lichtwachter van de Amber. Schrijft op wie er thuis is.'],
  ['Mama', 7, 'mama', 'Blauwgrijs, met een naald van visgraat. Zegt weinig, ziet alles.'],
  ['Marigold', 10, 'marigold', 'De oudste. Telt, regelt en slaapt pas als het klopt.'],
  ['Otis', 10, 'otis', 'Heeft altijd honger en geeft altijd weg.'],
  ['Teal', 14, 'teal', 'Is doof en mist niets. Luistert met zijn poten.'],
  ['Wren', 10, 'wren', 'De kleinste. Wil hoger.'],
  ['Papa', 11, 'papa', 'Loods in de haven. Kan vliegen, zegt hij.'],
  ['Kapitein', 17, 'kapitein', 'De havenhond. Hard, niet boos.'],
];
export function Logbook({ onClose, onAnim }: { onClose(): void; onAnim(nr: number): void }) {
  const camp = useGame((s) => s.camp);
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('log');
  const done = camp.done;
  return (
    <div className="lg">
      <header className="qm-head">
        <button className="ch-btn" onClick={() => { sfx('close'); onClose(); }} aria-label="Terug">
          <BackIcon size={24} />
        </button>
        <h1>Logboek</h1>
        <i style={{ width: 44 }} />
      </header>
      <nav className="lg-tabs">
        {TABS.map(([k, n]) => (
          <button key={k} className={tab === k ? 'is-on' : ''} onClick={() => { sfx('tap'); setTab(k); }}>
            {n}
          </button>
        ))}
      </nav>
      <div className="lg-page" key={tab}>
        {tab === 'log' &&
          (done ? (
            CHAPTERS.map((c) => {
              const list = MISSIONS.filter((m) => m.ch === c.nr && m.nr <= done).reverse();
              return (
                !!list.length && (
                  <section key={c.nr}>
                    <h2 style={{ color: c.color }}>{c.name}</h2>
                    {list.map((m) => (
                      <p key={m.nr} className="lg-line">
                        <i>{m.nr}</i>
                        <span>{m.log}</span>
                      </p>
                    ))}
                  </section>
                )
              );
            }).reverse()
          ) : (
            <p className="lg-none">Er staat nog niets in.</p>
          ))}
        {tab === 'ask' && (
          <>
            {QUESTIONS.filter((q) => q.at <= done).map((q) => (
              <p key={q.q} className={`lg-ask ${q.end <= done ? 'is-known' : ''}`}>
                {q.q}
              </p>
            ))}
            {!QUESTIONS.some((q) => q.at <= done) && <p className="lg-none">Nog geen vragen.</p>}
          </>
        )}
        {tab === 'film' &&
          ANIMS.map((a) =>
            camp.seen.includes(a.nr) ? (
              <button key={a.nr} className="lg-film" onClick={() => { sfx('select'); onAnim(a.nr); }}>
                <PlayIcon size={22} />
                <b>{a.name}</b>
                <small>{a.sec} s</small>
              </button>
            ) : (
              <div key={a.nr} className="lg-film is-later">
                <b>…</b>
              </div>
            ),
          )}
        {tab === 'who' &&
          WHO.filter((w) => w[1] <= done + 1)
            .map(([n, , id, t]) => (
              <div key={n} className="lg-who" style={{ ['--c' as string]: SPEAKERS[n] }}>
                <i className={`is-${id}`}>{n === 'De Stilte' ? '…' : <Face who={id as Who} size={60} />}</i>
                <span>
                  <b>{n}</b>
                  {t}
                </span>
              </div>
            ))}
        {tab === 'song' &&
          (done >= 21 ? (
            <div className="lg-song">
              {SONG.map((l, i) => (
                <p key={i}>{i === 7 ? 'dan ben je alleen…' : l}</p>
              ))}
            </div>
          ) : (
            <p className="lg-none">Dat hoor je later.</p>
          ))}
      </div>
    </div>
  );
}
