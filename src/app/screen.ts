/**
 * An iPhone app on the home screen sometimes tells its page that the screen is
 * as much shorter as the status bar is high. The page then starts at the very
 * top and stops too early: a dark strip stays empty at the bottom. When that
 * happens the page is made as tall as the screen really is.
 */
export interface Seen {
  /** started from the home screen of an iPhone or iPad */
  app: boolean;
  /** what the page was told */
  w: number;
  h: number;
  /** how high the glass is */
  screen: number;
}

/** how tall the page should be; 0: it is right as it is */
export function tallAs({ app, w, h, screen }: Seen): number {
  const gap = screen - h;
  // more than a status bar: something else (a keyboard, half a screen) is going on
  return app && h > w && gap > 0 && gap <= 70 ? screen : 0;
}

export function fitScreen() {
  const nav = navigator as Navigator & { standalone?: boolean };
  // only Safari knows this word
  if (nav.standalone !== true) return;
  const root = document.documentElement;
  const look = () => {
    const h = tallAs({ app: true, w: window.innerWidth, h: window.innerHeight, screen: window.screen.height });
    root.classList.toggle('is-tall', h > 0);
    if (h) root.style.setProperty('--app-h', `${h}px`);
    else root.style.removeProperty('--app-h');
  };
  look();
  // it is not always there right away, and it can come and go
  for (const e of ['resize', 'orientationchange', 'pageshow']) window.addEventListener(e, look);
  document.addEventListener('visibilitychange', look);
  setTimeout(look, 400);
}
