const IL_PREFIX = '+972';
const PS_PREFIX = '+970';

/**
 * Strips national trunk leading zeros after +972 / +970 for E.164-style numbers.
 */
export function normalizeIsraelPalestinePhone(phone: string): string {
  const trimmed = phone.trim();
  if (!trimmed) {
    return trimmed;
  }

  const compact = trimmed.replace(/\s/g, '');

  if (compact.startsWith(IL_PREFIX)) {
    const rest = compact.slice(IL_PREFIX.length).replace(/^0+/, '');

    return IL_PREFIX + rest;
  }

  if (compact.startsWith(PS_PREFIX)) {
    const rest = compact.slice(PS_PREFIX.length).replace(/^0+/, '');

    return PS_PREFIX + rest;
  }

  return trimmed;
}
