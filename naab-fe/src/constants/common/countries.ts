import type { Country } from '@/@types/common/constants/countries';
import { PHONE_COUNTRY_ROWS } from '@naab/shared/phone';

export type { Country } from '@/@types/common/constants/countries';

const COUNTRY_FLAG_BY_CODE: Record<string, string> = {
  AF: '🇦🇫',
  AL: '🇦🇱',
  DZ: '🇩🇿',
  AR: '🇦🇷',
  AM: '🇦🇲',
  AU: '🇦🇺',
  AT: '🇦🇹',
  AZ: '🇦🇿',
  BH: '🇧🇭',
  BD: '🇧🇩',
  BY: '🇧🇾',
  BE: '🇧🇪',
  BA: '🇧🇦',
  BR: '🇧🇷',
  BG: '🇧🇬',
  CA: '🇨🇦',
  CL: '🇨🇱',
  CN: '🇨🇳',
  CO: '🇨🇴',
  HR: '🇭🇷',
  CY: '🇨🇾',
  CZ: '🇨🇿',
  DK: '🇩🇰',
  EG: '🇪🇬',
  EE: '🇪🇪',
  FI: '🇫🇮',
  FR: '🇫🇷',
  GE: '🇬🇪',
  DE: '🇩🇪',
  GR: '🇬🇷',
  HK: '🇭🇰',
  HU: '🇭🇺',
  IS: '🇮🇸',
  IN: '🇮🇳',
  ID: '🇮🇩',
  IR: '🇮🇷',
  IQ: '🇮🇶',
  IE: '🇮🇪',
  IL: '🇮🇱',
  IT: '🇮🇹',
  JP: '🇯🇵',
  JO: '🇯🇴',
  KZ: '🇰🇿',
  KE: '🇰🇪',
  KR: '🇰🇷',
  KW: '🇰🇼',
  LV: '🇱🇻',
  LB: '🇱🇧',
  LY: '🇱🇾',
  LI: '🇱🇮',
  LT: '🇱🇹',
  LU: '🇱🇺',
  MY: '🇲🇾',
  MT: '🇲🇹',
  MX: '🇲🇽',
  MA: '🇲🇦',
  NL: '🇳🇱',
  NZ: '🇳🇿',
  NG: '🇳🇬',
  NO: '🇳🇴',
  OM: '🇴🇲',
  PK: '🇵🇰',
  PS: '🇵🇸',
  PE: '🇵🇪',
  PH: '🇵🇭',
  PL: '🇵🇱',
  PT: '🇵🇹',
  QA: '🇶🇦',
  RO: '🇷🇴',
  RU: '🇷🇺',
  SA: '🇸🇦',
  RS: '🇷🇸',
  SG: '🇸🇬',
  SK: '🇸🇰',
  SI: '🇸🇮',
  ZA: '🇿🇦',
  ES: '🇪🇸',
  SD: '🇸🇩',
  SE: '🇸🇪',
  CH: '🇨🇭',
  SY: '🇸🇾',
  TW: '🇹🇼',
  TH: '🇹🇭',
  TN: '🇹🇳',
  TR: '🇹🇷',
  UA: '🇺🇦',
  AE: '🇦🇪',
  GB: '🇬🇧',
  US: '🇺🇸',
  UY: '🇺🇾',
  VE: '🇻🇪',
  VN: '🇻🇳',
  YE: '🇾🇪'
};

export const COUNTRIES: Country[] = PHONE_COUNTRY_ROWS.map(
  ([code, dialCode]) => ({
    code,
    dialCode,
    flag: COUNTRY_FLAG_BY_CODE[code] ?? ''
  })
);

const FALLBACK_COUNTRY_CODE = 'PS';

const TIMEZONE_TO_COUNTRY = Object.fromEntries([
  ['Africa/Algiers', 'DZ'],
  ['Africa/Cairo', 'EG'],
  ['Africa/Casablanca', 'MA'],
  ['Africa/Johannesburg', 'ZA'],
  ['Africa/Khartoum', 'SD'],
  ['Africa/Lagos', 'NG'],
  ['Africa/Nairobi', 'KE'],
  ['Africa/Tripoli', 'LY'],
  ['Africa/Tunis', 'TN'],
  ['America/Argentina/Buenos_Aires', 'AR'],
  ['America/Bogota', 'CO'],
  ['America/Caracas', 'VE'],
  ['America/Chicago', 'US'],
  ['America/Denver', 'US'],
  ['America/Lima', 'PE'],
  ['America/Los_Angeles', 'US'],
  ['America/Mexico_City', 'MX'],
  ['America/Montevideo', 'UY'],
  ['America/New_York', 'US'],
  ['America/Phoenix', 'US'],
  ['America/Santiago', 'CL'],
  ['America/Sao_Paulo', 'BR'],
  ['America/Toronto', 'CA'],
  ['America/Vancouver', 'CA'],
  ['America/Winnipeg', 'CA'],
  ['Asia/Aden', 'YE'],
  ['Asia/Almaty', 'KZ'],
  ['Asia/Amman', 'JO'],
  ['Asia/Baghdad', 'IQ'],
  ['Asia/Bahrain', 'BH'],
  ['Asia/Baku', 'AZ'],
  ['Asia/Bangkok', 'TH'],
  ['Asia/Beirut', 'LB'],
  ['Asia/Colombo', 'LK'],
  ['Asia/Damascus', 'SY'],
  ['Asia/Dhaka', 'BD'],
  ['Asia/Dubai', 'AE'],
  ['Asia/Gaza', 'PS'],
  ['Asia/Hebron', 'PS'],
  ['Asia/Ho_Chi_Minh', 'VN'],
  ['Asia/Hong_Kong', 'HK'],
  ['Asia/Istanbul', 'TR'],
  ['Asia/Jakarta', 'ID'],
  ['Asia/Jerusalem', 'IL'],
  ['Asia/Karachi', 'PK'],
  ['Asia/Kolkata', 'IN'],
  ['Asia/Kuala_Lumpur', 'MY'],
  ['Asia/Kuwait', 'KW'],
  ['Asia/Manila', 'PH'],
  ['Asia/Muscat', 'OM'],
  ['Asia/Qatar', 'QA'],
  ['Asia/Riyadh', 'SA'],
  ['Asia/Seoul', 'KR'],
  ['Asia/Shanghai', 'CN'],
  ['Asia/Singapore', 'SG'],
  ['Asia/Taipei', 'TW'],
  ['Asia/Tbilisi', 'GE'],
  ['Asia/Tehran', 'IR'],
  ['Asia/Tokyo', 'JP'],
  ['Asia/Yerevan', 'AM'],
  ['Atlantic/Reykjavik', 'IS'],
  ['Australia/Melbourne', 'AU'],
  ['Australia/Sydney', 'AU'],
  ['Europe/Amsterdam', 'NL'],
  ['Europe/Athens', 'GR'],
  ['Europe/Belgrade', 'RS'],
  ['Europe/Berlin', 'DE'],
  ['Europe/Bratislava', 'SK'],
  ['Europe/Brussels', 'BE'],
  ['Europe/Bucharest', 'RO'],
  ['Europe/Budapest', 'HU'],
  ['Europe/Copenhagen', 'DK'],
  ['Europe/Dublin', 'IE'],
  ['Europe/Helsinki', 'FI'],
  ['Europe/Istanbul', 'TR'],
  ['Europe/Kiev', 'UA'],
  ['Europe/Kyiv', 'UA'],
  ['Europe/Lisbon', 'PT'],
  ['Europe/Ljubljana', 'SI'],
  ['Europe/London', 'GB'],
  ['Europe/Luxembourg', 'LU'],
  ['Europe/Madrid', 'ES'],
  ['Europe/Malta', 'MT'],
  ['Europe/Minsk', 'BY'],
  ['Europe/Moscow', 'RU'],
  ['Europe/Nicosia', 'CY'],
  ['Europe/Oslo', 'NO'],
  ['Europe/Paris', 'FR'],
  ['Europe/Prague', 'CZ'],
  ['Europe/Riga', 'LV'],
  ['Europe/Rome', 'IT'],
  ['Europe/Sarajevo', 'BA'],
  ['Europe/Sofia', 'BG'],
  ['Europe/Stockholm', 'SE'],
  ['Europe/Tallinn', 'EE'],
  ['Europe/Vaduz', 'LI'],
  ['Europe/Vienna', 'AT'],
  ['Europe/Vilnius', 'LT'],
  ['Europe/Warsaw', 'PL'],
  ['Europe/Zagreb', 'HR'],
  ['Europe/Zurich', 'CH'],
  ['Pacific/Auckland', 'NZ']
]) as Record<string, string>;

const COUNTRY_BY_CODE = new Map(
  COUNTRIES.map((country) => [country.code, country])
);

function detectCountryCode(): string {
  try {
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

    return (timeZone && TIMEZONE_TO_COUNTRY[timeZone]) || FALLBACK_COUNTRY_CODE;
  } catch {
    return FALLBACK_COUNTRY_CODE;
  }
}

export function getDefaultCountry(): Country {
  const code = detectCountryCode();

  return (
    COUNTRY_BY_CODE.get(code) ??
    COUNTRY_BY_CODE.get(FALLBACK_COUNTRY_CODE) ??
    COUNTRIES[0]
  );
}

export function findCountryByDialCode(fullPhone: string): Country | undefined {
  return [...COUNTRIES]
    .sort((a, b) => b.dialCode.length - a.dialCode.length)
    .find((c) => fullPhone.startsWith(c.dialCode));
}
