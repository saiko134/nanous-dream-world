/**
 * The net under the whole game. Should one screen trip over something, the
 * player lands on a friendly page instead of in an empty window. The save is not
 * touched: one tap brings them back to the menu.
 */
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { TAB, useNav } from '../app/nav';
import { Btn } from './components';
import { SvgDefs } from './icons';
import { SkyBackdrop, SleepyCloud } from './Logo';

export class SafetyNet extends Component<{ children: ReactNode }, { fell: boolean; falls: number }> {
  state = { fell: false, falls: 0 };

  static getDerivedStateFromError() {
    return { fell: true };
  }
  componentDidCatch(e: Error, info: ErrorInfo) {
    console.error('A screen tripped', e, info.componentStack);
    this.setState((s) => ({ falls: s.falls + 1 }));
  }
  private back = () => {
    // it fell again right away: only a fresh start helps
    if (this.state.falls > 1) return location.reload();
    const nav = useNav.getState();
    nav.endGame();
    nav.closeAll();
    nav.setTab(TAB.play);
    this.setState({ fell: false });
  };

  render() {
    if (!this.state.fell) return this.props.children;
    return (
      <div className="app-root">
        <SvgDefs />
        <div className="full-screen oops">
          <SkyBackdrop night />
          <SleepyCloud />
          <h2 className="t-stroke">Oops, a loose cloud!</h2>
          <p>Duddley tripped over something. Nothing is lost: everything you have is saved.</p>
          <Btn variant="gold" size="l" shine sound="select" onClick={this.back}>
            {this.state.falls > 1 ? 'START AGAIN' : 'BACK TO THE MENU'}
          </Btn>
        </div>
      </div>
    );
  }
}
