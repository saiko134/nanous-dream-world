/** Settings: music, sound effects and vibration toggles (separately), volumes, accessibility, reset. */
import { useState, type CSSProperties, type ReactNode } from 'react';
import { useNav } from '../app/nav';
import { GAME_IDS } from '../config/games';
import { useGame, clearResume, type Settings } from '../core/store';
import { Btn, Modal } from '../ui/components';
import { MusicIcon, SoundIcon, VibrateIcon, ShapesIcon, InfoIcon, EditIcon } from '../ui/icons';
import { sfx, haptic } from '../core/feedback';
import { leaderboard } from '../services/leaderboard';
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

export function SettingsScreen() {
  const pop = useNav((s) => s.pop);
  const settings = useGame((s) => s.settings);
  const setSetting = useGame((s) => s.setSetting);
  const resetAll = useGame((s) => s.resetAll);
  const setPhase = useNav((s) => s.setPhase);
  const [confirmReset, setConfirmReset] = useState(0);
  const [renaming, setRenaming] = useState(false);

  const toggle = (k: keyof Settings) => {
    const v = !settings[k];
    setSetting(k, v as never);
    if (k === 'haptics' && v) haptic('medium');
    sfx(v ? 'select' : 'close');
  };

  return (
    <Modal title="Settings" onClose={pop} className="settings-modal">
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
      <Row icon={<VibrateIcon off={!settings.haptics} />} label="Vibration" hint="Haptic feedback on supported phones">
        <button className={`toggle ${settings.haptics ? 'on' : ''}`} onClick={() => toggle('haptics')} aria-pressed={settings.haptics} aria-label="Vibration" />
      </Row>
      <Row icon={<ShapesIcon />} label="Colour symbols" hint="Shapes on jewels for colour-blind play">
        <button className={`toggle ${settings.symbols ? 'on' : ''}`} onClick={() => toggle('symbols')} aria-pressed={settings.symbols} aria-label="Colour symbols" />
      </Row>
      <Row icon={<EditIcon />} label="Player name">
        <Btn size="s" variant="lav" onClick={() => setRenaming(true)}>
          Rename
        </Btn>
      </Row>
      <div className="set-info">
        <InfoIcon />
        <span>
          {leaderboard.mode === 'local-test'
            ? 'Leaderboard: local test mode. Nothing leaves this device.'
            : 'Leaderboard: online. Only your name, cat look and best level results are shared.'}
        </span>
      </div>
      <div className="set-danger">
        {confirmReset === 0 ? (
          <Btn size="s" variant="bord" onClick={() => setConfirmReset(1)}>
            Reset progress
          </Btn>
        ) : (
          <div className="set-confirm">
            <span>Erase all progress, coins and skins on this device? This cannot be undone.</span>
            <div className="pm-row">
              <Btn size="s" variant="cream" sound="close" onClick={() => setConfirmReset(0)}>
                Keep
              </Btn>
              <Btn
                size="s"
                variant="bord"
                onClick={() => {
                  resetAll();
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
                Erase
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
