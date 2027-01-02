import { lazy, Suspense, useEffect, useState } from 'react';
import { ToastLayer } from './ui/toast';
import { SvgDefs } from './ui/icons';
import { MoonDefs } from './ui/moon';
import { watchMoon } from './core/moon';
import { MOON_ON } from './config/seasons';
import { bindAudioSettings } from './core/feedback';
import { audio } from './core/audio/engine';
import { TAB, useNav, type GameSession, type Overlay } from './app/nav';
import { useGame } from './core/store';
import { leaderboard, startScoreSync } from './services/leaderboard';
import { Splash } from './screens/Splash';
import { DreamSplash } from './screens/DreamSplash';
import { Onboarding } from './screens/Onboarding';
import { Hub } from './screens/Hub';
import { BattlePassScreen } from './screens/BattlePass';
import { SeasonScreen } from './screens/Season';
import { CollectScreen } from './ui/collect';
import { PodiumEditor } from './screens/PodiumEditor';
import { LeaderboardScreen } from './screens/Leaderboard';
import { BoardScreen } from './screens/Board';
import { MoonScreen } from './screens/Moon';
import { MoonriseScreen } from './screens/Moonrise';
import { ProfileScreen } from './screens/Profile';
import { PlayerScreen } from './screens/Player';
import { SettingsScreen } from './screens/Settings';
import { LevelMapScreen } from './screens/LevelMap';
import { UpdatesScreen } from './screens/Updates';
import { SkyBackdrop, MainLogo } from './ui/Logo';
import { RoadScreen } from './screens/Road';
import { UpdateGate } from './screens/UpdateGate';
import { PlushScreen } from './screens/Plushes';
import { WheelScreen } from './screens/Wheel';
import { ChestCall } from './screens/Chests';
import { GuestBook, StreetScreen } from './screens/Street';
import { startHouseSync } from './services/houses';
import { NewYearScreen } from './screens/NewYear';
import { BackupScreen, MovedGate, RestoreScreen } from './screens/Backup';
import { startBackups, useBackup } from './services/backup';
import { mustUpdate, useUpdate } from './pwa/update';

const DreamRoomsScreen = lazy(() => import('./games/dreamrooms/DreamRoomsScreen'));
const JumpScreen = lazy(() => import('./games/dudleyjump/JumpScreen'));
const BlocksScreen = lazy(() => import('./games/dreamblocks/BlocksScreen'));
const WarsScreen = lazy(() => import('./games/dreamwars/WarsScreen'));
const ColorSortScreen = lazy(() => import('./games/colorsort/ColorSortScreen'));
const VisitScreen = lazy(() => import('./home/VisitScreen'));
const ClockScreen = lazy(() => import('./screens/Clock'));
const DeliveryScreen = lazy(() => import('./screens/Delivery'));
const PaintingsScreen = lazy(() => import('./screens/Paintings'));
const FridgeScreen = lazy(() => import('./games/fridgedreams/FridgeScreen'));
const DevTools = import.meta.env.DEV ? lazy(() => import('./dev/DevTools')) : null;
// dev builds only: lets QA scripts jump straight to a level (use with ?sandbox)
if (import.meta.env.DEV) Object.assign(window, { __nav: useNav, __game: useGame, __board: leaderboard });

function OverlayView({ o }: { o: Overlay }) {
  switch (o.kind) {
    case 'battlepass':
      return <BattlePassScreen tier={o.tier} />;
    case 'road':
      return <RoadScreen view={o.view} page={o.page} open={o.open} />;
    case 'chests':
      return <ChestCall />;
    case 'plushes':
      return <PlushScreen pick={o.pick} />;
    case 'newyear':
      return <NewYearScreen />;
    case 'street':
      return <StreetScreen />;
    case 'guestbook':
      return <GuestBook />;
    case 'visit':
      return (
        <Suspense fallback={<div className="full-screen vs-screen" />}>
          <VisitScreen key={o.id} id={o.id} name={o.name} />
        </Suspense>
      );
    case 'wheel':
      return <WheelScreen />;
    case 'collect':
      return <CollectScreen album={o.album} />;
    case 'season':
      return <SeasonScreen />;
    case 'podium':
      return <PodiumEditor />;
    case 'leaderboard':
      return MOON_ON ? <BoardScreen /> : <LeaderboardScreen />;
    case 'moon':
      return <MoonScreen />;
    case 'clock':
      return (
        <Suspense fallback={<div className="full-screen bb-screen" />}>
          <ClockScreen />
        </Suspense>
      );
    case 'delivery':
      return (
        <Suspense fallback={<div className="full-screen" style={{ background: '#3c1a85' }} />}>
          <DeliveryScreen />
        </Suspense>
      );
    case 'moonrise':
      return <MoonriseScreen />;
    case 'profile':
      return <ProfileScreen />;
    case 'player':
      return <PlayerScreen e={o.entry} filter={o.filter} />;
    case 'settings':
      return <SettingsScreen />;
    case 'updates':
      return <UpdatesScreen />;
    case 'backup':
      return <BackupScreen />;
    case 'restore':
      return <RestoreScreen onClose={useNav.getState().pop} />;
    case 'levels':
      return <LevelMapScreen game={o.game} focus={o.focus} />;
    case 'paintings':
      return (
        <Suspense fallback={<GameLoading />}>
          <PaintingsScreen focus={o.focus} />
        </Suspense>
      );
  }
}

const Start = MOON_ON ? DreamSplash : Splash;

function GameLoading() {
  return (
    <div className="full-screen game-loading">
      <SkyBackdrop night />
      <MainLogo width={200} />
      <div className="gl-dots">
        <i />
        <i />
        <i />
      </div>
    </div>
  );
}

function GameHost({ s }: { s: GameSession }) {
  return (
    <Suspense fallback={<GameLoading />}>
      {s.game === 'dreamrooms' && <DreamRoomsScreen key={s.key} level={s.level} />}
      {s.game === 'dudleyjump' && <JumpScreen key={s.key} />}
      {s.game === 'dreamblocks' && <BlocksScreen key={s.key} />}
      {s.game === 'dreamwars' && <WarsScreen key={s.key} />}
      {s.game === 'colorsort' && <ColorSortScreen key={s.key} level={s.level} />}
      {s.game === 'fridgedreams' && <FridgeScreen key={s.key} level={s.level} />}
    </Suspense>
  );
}

export function App() {
  const phase = useNav((s) => s.phase);
  const overlays = useNav((s) => s.overlays);
  const session = useNav((s) => s.session);
  const setPhase = useNav((s) => s.setPhase);
  const update = useUpdate((s) => mustUpdate(s));
  const moved = useBackup((s) => !!s.moved);
  const hasProfile = useGame((s) => !!s.profile);
  const [hash, setHash] = useState(location.hash);

  useEffect(() => bindAudioSettings(), []);
  useEffect(() => (MOON_ON ? watchMoon() : undefined), []);
  useEffect(() => startScoreSync(), []);
  useEffect(() => startHouseSync(), []);
  useEffect(() => startBackups(), []);
  useEffect(() => {
    const f = () => setHash(location.hash);
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  // hub music whenever no game is running (Dudley's house has its own)
  useEffect(() => {
    if (phase !== 'splash' && !session && useNav.getState().tab !== TAB.home) audio.setTheme('hub');
  }, [phase, session]);
  // Android back button / browser back closes the top overlay first
  useEffect(() => {
    const onPop = () => {
      const n = useNav.getState();
      if (n.overlays.length) n.pop();
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  if (DevTools && hash.startsWith('#/dev')) {
    return (
      <div className="app-root">
        <SvgDefs />
        <MoonDefs />
        <Suspense fallback={null}>
          <DevTools route={hash} />
        </Suspense>
        <ToastLayer />
      </div>
    );
  }

  return (
    <div className="app-root">
      <SvgDefs />
      <MoonDefs />
      {phase === 'splash' && <Start onDone={() => setPhase(hasProfile ? 'hub' : 'intro')} />}
      {phase === 'intro' && <Onboarding />}
      {phase === 'hub' && hasProfile && <Hub hidden={!!session} />}
      {phase === 'hub' && !session && overlays.map((o, i) => <OverlayView key={`${o.kind}-${i}`} o={o} />)}
      {phase === 'hub' && session && <GameHost s={session} />}
      {phase === 'hub' && hasProfile && !session && !overlays.length && (update ? <UpdateGate /> : moved && <MovedGate />)}
      <ToastLayer />
    </div>
  );
}
