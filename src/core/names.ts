/**
 * Player-name validation. Names are display names only: identity is the
 * internal player id (and, online, the anonymous auth user), so two players
 * may share a name without ever sharing a profile.
 */
export const NAME_MIN = 3;
export const NAME_MAX = 16;

// Small, conservative blocklist (substring match on a normalised name).
const BLOCKED = [
  'fuck', 'shit', 'bitch', 'cunt', 'nigg', 'fag', 'whore', 'slut', 'dick', 'pussy', 'rape', 'nazi', 'hitler',
  'kanker', 'kut', 'hoer', 'tering', 'admin', 'moderator', 'anthropic', 'supabase',
];

export type NameCheck = { ok: true; name: string } | { ok: false; reason: string };

export function normaliseName(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

export function validateName(raw: string): NameCheck {
  const name = normaliseName(raw);
  if (name.length < NAME_MIN) return { ok: false, reason: `Use at least ${NAME_MIN} characters.` };
  if (name.length > NAME_MAX) return { ok: false, reason: `Use at most ${NAME_MAX} characters.` };
  if (!/^[\p{L}\p{N} _.\-']+$/u.test(name)) return { ok: false, reason: 'Letters, numbers, spaces and _ . - only.' };
  if (!/[\p{L}]/u.test(name)) return { ok: false, reason: 'Include at least one letter.' };
  const flat = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z]/g, '')
    .replace(/0/g, 'o')
    .replace(/1/g, 'i');
  if (BLOCKED.some((w) => flat.includes(w))) return { ok: false, reason: 'Please choose a friendlier name.' };
  if (/^test\b/i.test(name)) return { ok: false, reason: 'That name is reserved.' };
  return { ok: true, name };
}

/** Short public tag derived from the private id, shown next to names (e.g. #4F2A). */
export function tagFromId(id: string): string {
  return id.replace(/-/g, '').slice(-4).toUpperCase();
}
