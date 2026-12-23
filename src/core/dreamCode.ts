/**
 * The code of a dream: twelve characters that wake it up on any device.
 * 32 characters without lookalikes (no I, L, O or U), so 60 random bits:
 * far too many to guess, and still easy to copy by hand.
 */
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export const CODE_LENGTH = 12;

export const makeCode = (): string => [...crypto.getRandomValues(new Uint8Array(CODE_LENGTH))].map((n) => ALPHABET[n & 31]).join('');

/** What somebody typed or pasted: capitals, no dashes, and lookalikes put right. */
export function readCode(raw: string): string {
  // pasted together with the text around it: only the code itself
  const inside = /(?:^|[^0-9a-z])([0-9a-z]{4})[-–—]([0-9a-z]{4})[-–—]([0-9a-z]{4})(?![0-9a-z])/i.exec(raw);
  const text = inside ? inside[1] + inside[2] + inside[3] : raw;
  return text
    .toUpperCase()
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1')
    .replace(/[^0-9A-HJKMNP-TV-Z]/g, '')
    .slice(0, CODE_LENGTH);
}

export const isCode = (code: string) => /^[0-9A-HJKMNP-TV-Z]{12}$/.test(code);

/** The way it is shown: ABCD-EFGH-JKMN. Works for a code that is still being typed too. */
export const showCode = (code: string) => code.match(/.{1,4}/g)?.join('-') ?? '';
