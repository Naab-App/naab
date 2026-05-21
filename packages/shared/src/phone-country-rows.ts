/** ISO country code and E.164 dial code (no UI flags). */
export const PHONE_COUNTRY_ROWS = [
  ['AF', '+93'],
  ['AL', '+355'],
  ['DZ', '+213'],
  ['AR', '+54'],
  ['AM', '+374'],
  ['AU', '+61'],
  ['AT', '+43'],
  ['AZ', '+994'],
  ['BH', '+973'],
  ['BD', '+880'],
  ['BY', '+375'],
  ['BE', '+32'],
  ['BA', '+387'],
  ['BR', '+55'],
  ['BG', '+359'],
  ['CA', '+1'],
  ['CL', '+56'],
  ['CN', '+86'],
  ['CO', '+57'],
  ['HR', '+385'],
  ['CY', '+357'],
  ['CZ', '+420'],
  ['DK', '+45'],
  ['EG', '+20'],
  ['EE', '+372'],
  ['FI', '+358'],
  ['FR', '+33'],
  ['GE', '+995'],
  ['DE', '+49'],
  ['GR', '+30'],
  ['HK', '+852'],
  ['HU', '+36'],
  ['IS', '+354'],
  ['IN', '+91'],
  ['ID', '+62'],
  ['IR', '+98'],
  ['IQ', '+964'],
  ['IE', '+353'],
  ['IL', '+972'],
  ['IT', '+39'],
  ['JP', '+81'],
  ['JO', '+962'],
  ['KZ', '+7'],
  ['KE', '+254'],
  ['KR', '+82'],
  ['KW', '+965'],
  ['LV', '+371'],
  ['LB', '+961'],
  ['LY', '+218'],
  ['LI', '+423'],
  ['LT', '+370'],
  ['LU', '+352'],
  ['MY', '+60'],
  ['MT', '+356'],
  ['MX', '+52'],
  ['MA', '+212'],
  ['NL', '+31'],
  ['NZ', '+64'],
  ['NG', '+234'],
  ['NO', '+47'],
  ['OM', '+968'],
  ['PK', '+92'],
  ['PS', '+970'],
  ['PE', '+51'],
  ['PH', '+63'],
  ['PL', '+48'],
  ['PT', '+351'],
  ['QA', '+974'],
  ['RO', '+40'],
  ['RU', '+7'],
  ['SA', '+966'],
  ['RS', '+381'],
  ['SG', '+65'],
  ['SK', '+421'],
  ['SI', '+386'],
  ['ZA', '+27'],
  ['ES', '+34'],
  ['SD', '+249'],
  ['SE', '+46'],
  ['CH', '+41'],
  ['SY', '+963'],
  ['TW', '+886'],
  ['TH', '+66'],
  ['TN', '+216'],
  ['TR', '+90'],
  ['UA', '+380'],
  ['AE', '+971'],
  ['GB', '+44'],
  ['US', '+1'],
  ['UY', '+598'],
  ['VE', '+58'],
  ['VN', '+84'],
  ['YE', '+967']
] as const;

export type PhoneCountryCode = (typeof PHONE_COUNTRY_ROWS)[number][0];

export const PHONE_COUNTRY_DIAL_CODES: readonly string[] = PHONE_COUNTRY_ROWS.map(
  (row) => row[1]
);

const PHONE_COUNTRY_DIAL_CODES_BY_LENGTH = [...PHONE_COUNTRY_DIAL_CODES].sort(
  (left, right) => right.length - left.length
);

export function isPhoneDialCodeOnlyCandidate(candidate: string): boolean {
  return PHONE_COUNTRY_DIAL_CODES_BY_LENGTH.some((dialCode) => dialCode === candidate);
}

export function findPhoneCountryDialCode(
  fullPhone: string
): string | undefined {
  return PHONE_COUNTRY_DIAL_CODES_BY_LENGTH.find((dialCode) =>
    fullPhone.startsWith(dialCode)
  );
}
