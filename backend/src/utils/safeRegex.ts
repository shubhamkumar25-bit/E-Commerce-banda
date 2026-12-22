/**
 * Utilities for safely turning user-supplied search text into MongoDB regexes.
 * Never pass raw request input to $regex / new RegExp — it allows ReDoS and
 * invalid patterns to crash requests with a 500.
 */

export const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Trim, cap and return a safe search term (or null when empty). */
export const parseSearchTerm = (value: unknown, maxLength = 80): string | null => {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLength);
};

/** Build a case-insensitive regex from escaped user text. */
export const buildSafeRegex = (value: string): RegExp =>
  new RegExp(escapeRegex(value), 'i');
