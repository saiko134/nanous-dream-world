/** A picture of every course, taken in the game itself. */
const PICS = import.meta.glob<string>('./pics/*.webp', { eager: true, query: '?url', import: 'default' });
export const coursePic = (index: number): string | undefined => PICS[`./pics/${index + 1}.webp`];
