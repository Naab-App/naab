/**
 * Utility to sanitize error messages from the backend.
 * If a message is too long, contains technical jargon, or is not user-friendly,
 * it will be replaced with a generic message.
 */

/** Maximum length for a user-friendly error message */
const MAX_MESSAGE_LENGTH = 200;

/** Patterns that indicate technical/non-user-friendly content */
const TECHNICAL_PATTERNS = [
  // Stack traces and code references
  /at\s+[\w.]+\s*\(/i,
  /^\s*at\s+/m,
  /Error:\s*at\s+/,
  /\.ts:\d+:\d+/,
  /\.js:\d+:\d+/,
  /node_modules/i,

  // JSON or object-like structures
  /^\s*\{[\s\S]*\}\s*$/,
  /^\s*\[[\s\S]*\]\s*$/,
  /"[^"]+"\s*:\s*"[^"]+"/,

  // SQL or database errors
  /SQLSTATE/i,
  /postgres/i,
  /prisma/i,
  /constraint/i,
  /foreign key/i,
  /unique constraint/i,
  /violates/i,

  // Technical validation messages (Zod, etc.)
  /Expected\s+\w+,\s+received\s+\w+/i,
  /invalid_type/i,
  /invalid_enum_value/i,
  /too_small/i,
  /too_big/i,
  /invalid_string/i,
  /invalid_union/i,

  // Internal server messages
  /Internal Server Error/i,
  /ECONNREFUSED/i,
  /ETIMEDOUT/i,
  /ENOTFOUND/i,
  /socket hang up/i,

  // Generic technical patterns
  /undefined is not/i,
  /cannot read propert/i,
  /is not a function/i,
  /null reference/i,
  /type error/i,

  // Hono/backend framework errors
  /hono/i,
  /middleware/i,
  /route handler/i
];

/**
 * Checks if a message appears to be technical/non-user-friendly
 */
function containsTechnicalContent(message: string): boolean {
  return TECHNICAL_PATTERNS.some((pattern) => pattern.test(message));
}

/**
 * Checks if a message is too long to be user-friendly
 */
function isTooLong(message: string): boolean {
  return message.length > MAX_MESSAGE_LENGTH;
}

/**
 * Checks if a message contains mostly non-word characters (likely JSON/code)
 */
function looksLikeCode(message: string): boolean {
  const wordCharCount = (message.match(/\w/g) || []).length;
  const specialCharCount = (message.match(/[{}[\]:,;()]/g) || []).length;

  // If special characters make up more than 20% of the message, it's likely code
  if (message.length > 50 && specialCharCount / message.length > 0.2) {
    return true;
  }

  // If the message has very long "words" (like UUIDs or hashes), it's technical
  const words = message.split(/\s+/);
  const hasVeryLongWords = words.some(
    (word) => word.length > 40 && /^[a-f0-9-]+$/i.test(word)
  );

  return hasVeryLongWords;
}

/**
 * Checks if an error message is readable and user-friendly.
 * Returns false if the message should be replaced with a generic one.
 */
export function isReadableErrorMessage(
  message: string | undefined | null
): boolean {
  if (!message) return false;

  const trimmed = message.trim();

  // Empty or whitespace-only messages are not readable
  if (!trimmed) return false;

  // Check for various issues
  if (isTooLong(trimmed)) return false;
  if (containsTechnicalContent(trimmed)) return false;
  if (looksLikeCode(trimmed)) return false;

  return true;
}

/**
 * Sanitizes an error message. If the message is not user-friendly,
 * returns undefined so the caller can use a fallback.
 */
export function sanitizeErrorMessage(
  message: string | undefined | null
): string | undefined {
  if (!message) return undefined;

  const trimmed = message.trim();

  if (isReadableErrorMessage(trimmed)) {
    return trimmed;
  }

  return undefined;
}
