/** Settings: music, sound effects and vibration toggles (separately), volumes, accessibility, reset. */
import { useState, type CSSProperties, type ReactNode } from 'react';
import { useNav } from '../app/nav';
import { GAME_IDS } from '../config/games';
import { useGame, clearResume, type Settings } from '../core/store';
import { Btn, Modal } from '../ui/components';
import { CloudIcon, MusicIcon, SoundIcon, VibrateIcon, ShapesIcon, InfoIcon, EditIcon, SparkleIcon } from '../ui/icons';
import { sfx, haptic } from '../core/feedback';
import { audio } from '../core/audio/engine';
import { APP_VERSION, BUILD_VERSION } from '../config/updates';
import { leaderboard } from '../services/leaderboard';
import { HAS_BACKUP, forgetDream, sayGoodbye, useBackup } from '../services/backup';
import { showCode } from '../core/dreamCode';
import { useBackupStatus } from './Backup';
import { RenameModal } from './Profile';
import { toast } from '../ui/toast';

/** fill level for the custom slider track */
const fill = (v: number) => ({ '--v': `${Math.round(v * 100)}%` }) as CSSProperties;

function Row({ icon, label, hint, children }: { icon: ReactNode; label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="set-row">
      <span className="set-icon">{icon}</span>
      <span className="set-label">
        <b>{label}</b>
        {hint && <small>{hint}</small>}
      </span>
      {children}
    </div>
  );
}

/** Plays two chimes and says what the phone reports, so silence can be explained. */
function SoundCheck({ off }: { off: boolean }) {
  const [report, setReport] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const run = () => {
    if (busy) return;
    setBusy(true);
    audio
      .soundCheck()
      .catch((e) => String(e))
      .then((r) => {
        setReport(r);
        setTimeout(() => setBusy(false), 1400);
      });
  };
  return (
    <>
      <Row icon={<SoundIcon />} label="Sound check" hint="Two chimes: first low, then high">
        <Btn size="s" variant="mint" sound={null} onClick={run}>
          {busy ? 'Playing…' : 'Play'}
        </Btn>
      </Row>
      {report && (
        <div className="set-sound">
          {off && <b>Music and sound effects are both switched off above.</b>}
          <span>
            <b>Heard nothing?</b> Turn silent mode off, press the volume-up button while it plays, and check that your phone isn&apos;t connected to earbuds or a speaker.
          </span>
          <span>
            <b>Only the high one?</b> Close the game completely and open it again.
          </span>
          <code>
            {report} · v{BUILD_VERSION}
          </code>
        </div>
      )}
    </>
  );
}

export function SettingsScreen() {
  const pop = useNav((s) => s.pop);
  const push = useNav((s) => s.push);
  const settings = useGame((s) => s.settings);
  const setSetting = useGame((s) => s.setSetting);
  const resetAll = useGame((s) => s.resetAll);
  const setPhase = useNav((s) => s.setPhase);
  const [confirmReset, setConfirmReset] = useState(0);
  const [erasing, setErasing] = useState(false);
  const code = useBackup((b) => b.code);
  const backup = useBackupStatus();
  const [renaming, setRenaming] = useState(false);

  const toggle = (k: keyof Settings) => {
    const v = !settings[k];
    setSetting(k, v as never);
    if (k === 'haptics' && v) haptic('medium');
    sfx(v ? 'select' : 'close');
  };

  return (
    <Modal title="Settings" onClose={pop} className="settings-modal">
      {HAS_BACKUP && (
        <Row icon={<CloudIcon />} label="Dream code" hint={backup.text}>
          <Btn size="s" variant="gold" onClick={() => push({ kind: 'backup' })}>
            Show
          </Btn>
        </Row>
      )}
      <Row icon={<MusicIcon off={!settings.music} />} label="Music">
        <button className={`toggle ${settings.music ? 'on' : ''}`} onClick={() => toggle('music')} aria-pressed={settings.music} aria-label="Music" />
      </Row>
      {settings.music && (
        <input
          className="set-slider"
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={settings.musicVolume}
          style={fill(settings.musicVolume)}
          onChange={(e) => setSetting('musicVolume', parseFloat(e.target.value))}
          aria-label="Music volume"
        />
      )}
      <Row icon={<SoundIcon off={!settings.sfx} />} label="Sound effects">
        <button className={`toggle ${settings.sfx ? 'on' : ''}`} onClick={() => toggle('sfx')} aria-pressed={settings.sfx} aria-label="Sound effects" />
      </Row>
      {settings.sfx && (
        <input
          className="set-slider"
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={settings.sfxVolume}
          style={fill(settings.sfxVolume)}
          onChange={(e) => setSetting('sfxVolume', parseFloat(e.target.value))}
          onPointerUp={() => sfx('coin')}
          aria-label="Sound effects volume"
        />
      )}
      <SoundCheck off={!settings.music && !settings.sfx} />
      <Row icon={<VibrateIcon off={!settings.haptics} />} label="Vibration" hint="Haptic feedback on supported phones">
        <button className={`toggle ${settings.haptics ? 'on' : ''}`} onClick={() => toggle('haptics')} aria-pressed={settings.haptics} aria-label="Vibration" />
      </Row>
      <Row icon={<ShapesIcon />} label="Colour symbols" hint="Shapes on the colours, for colour-blind play">
        <button className={`toggle ${settings.symbols ? 'on' : ''}`} onClick={() => toggle('symbols')} aria-pressed={settings.symbols} aria-label="Colour symbols" />
      </Row>
      <Row icon={<EditIcon />} label="Player name">
        <Btn size="s" variant="lav" onClick={() => setRenaming(true)}>
          Rename
        </Btn>
      </Row>
      <Row icon={<SparkleIcon />} label="What's new" hint={`Version ${APP_VERSION}`}>
        <Btn size="s" variant="gold" onClick={() => push({ kind: 'updates' })}>
          Read
        </Btn>
      </Row>
      <div className="set-info">
        <InfoIcon />
        <span>
          {leaderboard.mode === 'offline'
            ? 'The online leaderboard is not open yet. Nothing leaves this device.'
            : 'Leaderboard: online. Others see your name, Dudley’s look, your collection and your best results. Your backup is private: only your dream code opens it.'}
        </span>
      </div>
      <div className="set-danger">
        {confirmReset === 0 ? (
          <Btn size="s" variant="bord" onClick={() => setConfirmReset(1)}>
            Reset progress
          </Btn>
        ) : (
          <div className="set-confirm">
            {code ? (
              <span>
                Start over, and leave the leaderboard? Write your code down first: it can bring this dream back.
                <b className="bk-keep">{showCode(code)}</b>
              </span>
            ) : (
              <span>Erase all progress, coins and skins on this device? This cannot be undone.</span>
            )}
            <div className="pm-row">
              <Btn size="s" variant="cream" sound="close" onClick={() => setConfirmReset(0)}>
                Keep
              </Btn>
              <Btn
                size="s"
                variant="bord"
                onClick={async () => {
                  if (erasing) return;
                  setErasing(true);
                  await sayGoodbye();
                  resetAll();
                  forgetDream();
                  try {
                    GAME_IDS.forEach(clearResume);
                  } catch {
                    /* ignore */
                  }
                  toast('Progress erased');
                  pop();
                  setPhase('intro');
                }}
              >
                {erasing ? 'One moment…' : 'Erase'}
              </Btn>
            </div>
          </div>
        )}
      </div>
      <p className="set-credits">Nanou&apos;s Dream world · all art, music and sounds are original and made in code.</p>
      {renaming && <RenameModal onClose={() => setRenaming(false)} />}
    </Modal>
  );
}
