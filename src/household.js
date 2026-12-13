// Household sharing helpers (no network here, so they can be tested).

export const HOUSEHOLD_LIMIT = 6;

/** A join code from what was typed: capitals and numbers only, 6 at most. */
export function cleanCode(text) {
  return String(text || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

/** "ABC234" shown as "ABC 234", easier to read out. */
export const showCode = (code) => (code && code.length === 6 ? `${code.slice(0, 3)} ${code.slice(3)}` : code || '');

const ERRORS = {
  'already-in-household': 'You\'re already in a household. Leave it first to join another.',
  'code-not-found': 'We couldn\'t find a household with that code. Check it and try again.',
  'household-full': `That household is full. It can have up to ${HOUSEHOLD_LIMIT} people.`,
};

/** A friendly message for a household error. */
export function householdError(err) {
  const code = err && (err.code || err.message);
  return ERRORS[code] || 'We couldn\'t reach Heads Up Home just now. Check your connection and try again.';
}

/** The message to send when inviting someone. */
export function inviteMessage(code) {
  return `Join my Heads Up Home household, so we share one cupboard and both hear about recalls.\n\n`
    + `1. Get Heads Up Home from Google Play\n2. Go to Cupboard, then Household\n3. Tap Join and enter this code: ${showCode(code)}`;
}

/**
 * The household's cupboard items as cupboard entries for this phone: read only, marked with who
 * added them. `dismissed` is this phone's own "not mine" list for shared items.
 */
export function sharedItemsFrom(rows, household, dismissed = {}) {
  if (!household || !Array.isArray(rows)) return [];
  const names = new Map((household.members || []).map((m) => [m.userId, m.name]));
  return rows
    .filter((r) => r && r.name && names.has(r.user_id))
    .map((r) => {
      const id = `h-${r.id}`;
      return {
        id, name: r.name, brand: r.brand || null, barcode: r.barcode || null,
        dismissed: dismissed[id] || [], shared: true, addedBy: names.get(r.user_id),
      };
    });
}

/** "Just you", "You and Sam", "You, Sam and Alex"… */
export function membersLine(household) {
  const others = ((household && household.members) || []).filter((m) => !m.isMe).map((m) => m.name);
  if (!others.length) return 'Just you so far';
  if (others.length === 1) return `You and ${others[0]}`;
  return `You, ${others.slice(0, -1).join(', ')} and ${others[others.length - 1]}`;
}
