// Household sharing helpers (no network here, so they can be tested).

export const HOUSEHOLD_LIMIT = 6;

/** Days a household keeps sharing after the Premium paying for it ends (the server decides). */
export const WARNING_DAYS = 7;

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
export function sharedItemsFrom(rows, household, dismissed = {}, now = new Date()) {
  if (!household || !Array.isArray(rows) || sharingState(household, now) === 'paused') return [];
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

// ───────────── When the Premium paying for the household ends ─────────────
// The household keeps sharing for 7 days, then pauses: everyone keeps their own cupboard and
// alerts. Renewing switches it back on. The server works this out and sends `sharing` and
// `endsAt`; these turn it into words.

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "Friday 20 December" (or "Fri 20 Dec" when short). */
export function dayLabel(iso, short = false) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const day = DAYS[d.getDay()];
  const month = MONTHS[d.getMonth()];
  return short ? `${day.slice(0, 3)} ${d.getDate()} ${month.slice(0, 3)}` : `${day} ${d.getDate()} ${month}`;
}

/** 'on', 'ending' (Premium has ended; sharing stops at endsAt) or 'paused'. Null with no household. */
export function sharingState(household, now = new Date()) {
  if (!household) return null;
  if (household.sharing === false) return 'paused';
  if (household.endsAt) {
    const ends = new Date(household.endsAt);
    if (!Number.isNaN(ends.getTime())) return ends > now ? 'ending' : 'paused';
  }
  return 'on';
}

const ownerName = (household) => {
  const owner = ((household && household.members) || []).find((m) => m.isOwner);
  return (owner && owner.name) || 'The person who started your household';
};

/**
 * What to tell this person about sharing ending or paused: { key, title, text, renew } or null
 * when all is well. `renew` is true for the person who pays (offer them Premium). `key` changes
 * when there's something new to say, so the pop-up shows once for each.
 */
export function sharingNotice(household, now = new Date()) {
  const state = sharingState(household, now);
  if (state !== 'ending' && state !== 'paused') return null;
  const key = `${household.code}:${state}:${household.endsAt || ''}`;
  const owner = !!household.isOwner;
  const who = ownerName(household);
  if (state === 'ending') {
    const day = dayLabel(household.endsAt);
    return owner
      ? { key, state, renew: true,
        title: `Household sharing ends ${day}`,
        text: `Your Premium has ended, so your household will stop sharing your cupboard on ${day}. Everyone keeps their own cupboard and alerts. Renew Premium to keep sharing.` }
      : { key, state, renew: false,
        title: `Household sharing ends ${day}`,
        text: `${who}'s Premium has ended. Until ${day} you'll still see the household's cupboard, get its alerts and have Premium. After that you'll keep your own cupboard and alerts.` };
  }
  return owner
    ? { key, state, renew: true,
      title: 'Household sharing is paused',
      text: 'Your Premium has ended, so everyone in your household now sees only their own cupboard. Renew Premium to switch sharing back on.' }
    : { key, state, renew: false,
      title: 'Household sharing is paused',
      text: `${who}'s Premium has ended, so you now see only your own cupboard. You still get alerts for everything in it. Sharing comes back on if they renew.` };
}

/** A short line for the Cupboard's household row. */
export function householdLine(household, now = new Date()) {
  const state = sharingState(household, now);
  if (state === 'ending') return `Sharing ends ${dayLabel(household.endsAt, true)}`;
  if (state === 'paused') return 'Sharing paused';
  return membersLine(household);
}
