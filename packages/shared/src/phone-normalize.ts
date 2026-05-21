const IL_PREFIX = '+972';
const PS_PREFIX = '+970';

const MOBILE_NSN_AFTER_COUNTRY = /^5\d{8}$/;

export function expandIsraelPalestinePhoneForNationalInput(
  phone: string
): string {
  const trimmed = phone.trim();
  if (!trimmed) {
    return trimmed;
  }

  const compact = trimmed.replace(/\s/g, '');

  if (compact.startsWith(IL_PREFIX)) {
    const rest = compact.slice(IL_PREFIX.length);
    if (MOBILE_NSN_AFTER_COUNTRY.test(rest)) {
      return `${IL_PREFIX}0${rest}`;
    }

    return compact;
  }

  if (compact.startsWith(PS_PREFIX)) {
    const rest = compact.slice(PS_PREFIX.length);
    if (MOBILE_NSN_AFTER_COUNTRY.test(rest)) {
      return `${PS_PREFIX}0${rest}`;
    }

    return compact;
  }

  return trimmed;
}

export function formatIsraelPalestinePhoneForLocalListDisplay(
  phone: string
): string {
  const trimmed = phone.trim();
  if (!trimmed) {
    return trimmed;
  }

  const compact = trimmed.replace(/\s/g, '');

  if (compact.startsWith(IL_PREFIX)) {
    const rest = compact.slice(IL_PREFIX.length);
    if (MOBILE_NSN_AFTER_COUNTRY.test(rest)) {
      return `0${rest}`;
    }

    return rest;
  }

  if (compact.startsWith(PS_PREFIX)) {
    const rest = compact.slice(PS_PREFIX.length);
    if (MOBILE_NSN_AFTER_COUNTRY.test(rest)) {
      return `0${rest}`;
    }

    return rest;
  }

  return trimmed;
}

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
