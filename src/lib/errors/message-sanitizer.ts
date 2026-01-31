const MAX_MESSAGE_LENGTH = 200;

const TECHNICAL_PATTERNS = [
  /at\s+[\w.]+\s*\(/i,
  /^\s*at\s+/m,
  /Error:\s*at\s+/,
  /\.ts:\d+:\d+/,
  /\.js:\d+:\d+/,
  /node_modules/i,

  /^\s*\{[\s\S]*\}\s*$/,
  /^\s*\[[\s\S]*\]\s*$/,
  /"[^"]+"\s*:\s*"[^"]+"/,

  /SQLSTATE/i,
  /postgres/i,
  /prisma/i,
  /constraint/i,
  /foreign key/i,
  /unique constraint/i,
  /violates/i,

  /Expected\s+\w+,\s+received\s+\w+/i,
  /invalid_type/i,
  /invalid_enum_value/i,
  /too_small/i,
  /too_big/i,
  /invalid_string/i,
  /invalid_union/i,

  /Internal Server Error/i,
  /ECONNREFUSED/i,
  /ETIMEDOUT/i,
  /ENOTFOUND/i,
  /socket hang up/i,

  /undefined is not/i,
  /cannot read propert/i,
  /is not a function/i,
  /null reference/i,
  /type error/i,

  /hono/i,
  /middleware/i,
  /route handler/i
];

function containsTechnicalContent(message: string): boolean {
  return TECHNICAL_PATTERNS.some((pattern) => pattern.test(message));
}

function isTooLong(message: string): boolean {
  return message.length > MAX_MESSAGE_LENGTH;
}

function looksLikeCode(message: string): boolean {
  const specialCharCount = (message.match(/[{}[\]:,;()]/g) || []).length;

  if (message.length > 50 && specialCharCount / message.length > 0.2) {
    return true;
  }

  const words = message.split(/\s+/);
  const hasVeryLongWords = words.some(
    (word) => word.length > 40 && /^[a-f0-9-]+$/i.test(word)
  );

  return hasVeryLongWords;
}

export function isReadableErrorMessage(
  message: string | undefined | null
): boolean {
  if (!message) return false;

  const trimmed = message.trim();

  if (!trimmed) return false;

  if (isTooLong(trimmed)) return false;
  if (containsTechnicalContent(trimmed)) return false;
  if (looksLikeCode(trimmed)) return false;

  return true;
}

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
