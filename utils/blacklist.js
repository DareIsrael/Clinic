/**
 * Blacklist normalisation and matching helpers.
 *
 * Pure functions only (no database access) so the same rules are used when
 * blacklist entries are saved and when booking requests are checked.
 */

// Shown to restricted customers. Deliberately does not mention the blacklist.
export const BOOKING_RESTRICTED_MESSAGE =
  'We are unable to complete your booking online. Please contact the clinic at (343) 887-3470 for assistance.';

export const BOOKING_RESTRICTED_CODE = 'BOOKING_RESTRICTED';

const asString = (value) => (typeof value === 'string' ? value : '');

/**
 * Lower-cases and trims an email, removes "+tag" sub-addressing, and removes
 * dots for Gmail addresses, so "John.Doe+clinic@GMAIL.com" and
 * "johndoe@gmail.com" are treated as the same mailbox.
 */
export function normalizeEmail(value) {
  const email = asString(value).trim().toLowerCase();
  const at = email.lastIndexOf('@');
  if (at <= 0 || at === email.length - 1) return '';

  let local = email.slice(0, at);
  let domain = email.slice(at + 1);

  const plus = local.indexOf('+');
  if (plus > 0) local = local.slice(0, plus);

  if (domain === 'gmail.com' || domain === 'googlemail.com') {
    local = local.replace(/\./g, '');
    domain = 'gmail.com';
  }

  return local ? `${local}@${domain}` : '';
}

/**
 * Keeps digits only and drops the North American country code, so
 * "+1 (343) 887-3470", "343.887.3470" and "13438873470" all become "3438873470".
 * Numbers shorter than 7 digits are ignored to avoid accidental matches.
 */
export function normalizePhone(value) {
  let digits = asString(value).replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('1')) digits = digits.slice(1);
  return digits.length >= 7 ? digits : '';
}

/**
 * Lower-cases, strips accents and punctuation, and collapses whitespace, so
 * "  José  O'Neil " becomes "jose oneil".
 */
export function normalizeName(value) {
  return asString(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z\s-]/g, '')
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Builds the MongoDB query used to find an active blacklist entry matching a
 * booking request.
 *
 * Matching rules:
 * - Exact (normalised) email match on an active entry -> restricted.
 * - Exact (normalised) phone match on an active entry -> restricted.
 * - Full-name match -> restricted ONLY when the entry was created with a name
 *   and no phone or email. Entries that include contact details are matched
 *   on those details, so other people who share the same name are not blocked.
 *
 * Returns null when the request contains nothing that could be matched.
 */
export function buildBlacklistMatchQuery({ firstName, lastName, fullName, email, phone } = {}) {
  const normalizedEmail = normalizeEmail(email);
  const normalizedPhone = normalizePhone(phone);
  const normalizedName = normalizeName(
    asString(fullName) || `${asString(firstName)} ${asString(lastName)}`
  );

  const conditions = [];
  if (normalizedEmail) conditions.push({ normalizedEmail });
  if (normalizedPhone) conditions.push({ normalizedPhone });
  if (normalizedName) {
    conditions.push({ normalizedName, normalizedEmail: '', normalizedPhone: '' });
  }

  if (conditions.length === 0) return null;
  return { isActive: true, $or: conditions };
}

