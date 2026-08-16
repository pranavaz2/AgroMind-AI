/**
 * Time Utilities
 * ──────────────
 * Shared date/time helper functions.
 */

/**
 * Returns a human-readable relative time string.
 * e.g. "5m ago", "3h ago", "2d ago"
 *
 * @param {string|Date} value - ISO date string or Date object
 * @returns {string}
 */
export function timeAgo(value) {
  const diff = Math.max(1, Math.floor((Date.now() - new Date(value).getTime()) / 60000));
  if (diff < 60) return `${diff}m ago`;
  if (diff < 1440) return `${Math.floor(diff / 60)}h ago`;
  if (diff < 10080) return `${Math.floor(diff / 1440)}d ago`;
  return new Date(value).toLocaleDateString();
}

/**
 * Returns initials from a full name (up to 2 characters).
 * e.g. "Pranav Azhar" → "PA", "Farmer" → "FA"
 *
 * @param {string} name
 * @returns {string}
 */
export function getInitials(name = 'Farmer') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'F';
}
