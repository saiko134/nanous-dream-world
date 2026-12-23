/**
 * A little clock for a show that plays by itself: "wait a second, then…".
 * Whoever cannot wait taps (`next`), and `stop` ends the show for good, also
 * when it is halfway.
 */
export class Stopped extends Error {
  constructor() {
    super('stopped');
  }
}

export class Script {
  private go: { soft: boolean; done: () => void; fail: (e: Error) => void } | null = null;
  over = false;

  /** `soft`: a tap ends this wait early */
  wait(ms: number, soft = false): Promise<void> {
    if (this.over) return Promise.reject(new Stopped());
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => done(), ms);
      const done = () => {
        clearTimeout(t);
        this.go = null;
        resolve();
      };
      this.go = {
        soft,
        done,
        fail: (e) => {
          clearTimeout(t);
          this.go = null;
          reject(e);
        },
      };
    });
  }
  /** A tap. Says whether it made any difference. */
  next(): boolean {
    if (!this.go?.soft) return false;
    this.go.done();
    return true;
  }
  stop() {
    this.over = true;
    this.go?.fail(new Stopped());
  }
  /** Plays it; being stopped is not a mistake. */
  async play(f: () => Promise<void>) {
    try {
      await f();
    } catch (e) {
      if (!(e instanceof Stopped)) throw e;
    }
  }
}
