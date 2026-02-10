export interface Country {
  code: string;
  dialCode: string;
  flag: string;
}

export const COUNTRIES: Country[] = [
  { code: 'PS', dialCode: '+970', flag: '🇵🇸' },
  { code: 'IL', dialCode: '+972', flag: '🇮🇱' },
  { code: 'SA', dialCode: '+966', flag: '🇸🇦' },
  { code: 'AE', dialCode: '+971', flag: '🇦🇪' },
  { code: 'EG', dialCode: '+20', flag: '🇪🇬' },
  { code: 'JO', dialCode: '+962', flag: '🇯🇴' },
  { code: 'KW', dialCode: '+965', flag: '🇰🇼' },
  { code: 'BH', dialCode: '+973', flag: '🇧🇭' },
  { code: 'QA', dialCode: '+974', flag: '🇶🇦' },
  { code: 'OM', dialCode: '+968', flag: '🇴🇲' },
  { code: 'YE', dialCode: '+967', flag: '🇾🇪' },
  { code: 'IQ', dialCode: '+964', flag: '🇮🇶' },
  { code: 'SY', dialCode: '+963', flag: '🇸🇾' },
  { code: 'LB', dialCode: '+961', flag: '🇱🇧' },
  { code: 'LY', dialCode: '+218', flag: '🇱🇾' },
  { code: 'TN', dialCode: '+216', flag: '🇹🇳' },
  { code: 'DZ', dialCode: '+213', flag: '🇩🇿' },
  { code: 'MA', dialCode: '+212', flag: '🇲🇦' },
  { code: 'SD', dialCode: '+249', flag: '🇸🇩' },
  { code: 'TR', dialCode: '+90', flag: '🇹🇷' }
];

export const DEFAULT_COUNTRY_CODE = 'PS';

export function getCountryByCode(code: string): Country | undefined {
  return COUNTRIES.find((country) => country.code === code);
}

export function getDefaultCountry(): Country {
  return getCountryByCode(DEFAULT_COUNTRY_CODE) ?? COUNTRIES[0];
}
