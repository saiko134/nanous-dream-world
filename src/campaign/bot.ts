/** Only while developing: tells the test where a careful player would put a finger now. */
export type Move = { do: 'hold' | 'tap'; x: number; y: number } | { do: 'drag'; x: number; y: number; tx: number; ty: number } | { do: 'wait' };
export const bot = (f: (() => Move) | null) => {
  if (import.meta.env.DEV) Object.assign(window, { __auto: f });
};
