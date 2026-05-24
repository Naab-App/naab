import type {
  ClientEnvironmentSummary,
  NavigatorUserAgentData
} from '@/@types/common/utils/client-environment-summary';

function userAgentData(): NavigatorUserAgentData | undefined {
  return (navigator as Navigator & { userAgentData?: NavigatorUserAgentData })
    .userAgentData;
}

const OS_FROM_UA = [
  [/Windows NT/i, 'Windows'],
  [/Mac OS X|Macintosh/i, 'macOS'],
  [/CrOS/i, 'Chrome OS'],
  [/Android/i, 'Android'],
  [/iPhone|iPad|iPod/i, 'iOS'],
  [/Linux/i, 'Linux']
] as const;

function osSummary(): string {
  const platform = userAgentData()?.platform?.trim();
  if (platform) return platform;

  const ua = navigator.userAgent;
  const match = OS_FROM_UA.find(([pattern]) => pattern.test(ua));
  if (match) return match[1];

  return navigator.platform || '—';
}

function browserSummary(): string {
  const brands = userAgentData()?.brands;
  if (brands?.length) {
    const notable = brands.filter(
      (b) =>
        b.brand !== 'Not;A=Brand' &&
        !/^Not$/i.test(b.brand) &&
        !/^Chromium$/i.test(b.brand)
    );
    const list = notable.length > 0 ? notable : brands;

    return list.map((b) => `${b.brand} ${b.version}`).join(', ');
  }

  const ua = navigator.userAgent;
  if (ua.includes('Firefox/')) {
    const version = /Firefox\/(\d+)/.exec(ua)?.[1];

    return version ? `Firefox ${version}` : 'Firefox';
  }
  if (
    ua.includes('Safari/') &&
    !ua.includes('Chrome') &&
    !ua.includes('Chromium')
  ) {
    const version = /Version\/([\d.]+)/.exec(ua)?.[1];

    return version ? `Safari ${version}` : 'Safari';
  }

  return ua.length > 160 ? `${ua.slice(0, 157)}…` : ua;
}

function formatUiLanguage(
  resolvedLocale: string,
  i18nLanguage: string
): string {
  try {
    const primary = i18nLanguage.split('-')[0] ?? i18nLanguage;
    const label = new Intl.DisplayNames([resolvedLocale], {
      type: 'language'
    }).of(primary);
    if (label) return `${label} (${i18nLanguage})`;
  } catch {
    /* invalid locale for Intl */
  }

  return i18nLanguage;
}

export function buildClientEnvironmentSummary(
  resolvedLocale: string,
  i18nLanguage: string
): ClientEnvironmentSummary {
  const screen = globalThis.screen;
  const languages = navigator.languages;

  return {
    os: osSummary(),
    browser: browserSummary(),
    dateTime: new Intl.DateTimeFormat(resolvedLocale, {
      dateStyle: 'full',
      timeStyle: 'long'
    }).format(new Date()),
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone ?? '—',
    pageUrl: window.location.href,
    screen: screen != null ? `${screen.width}×${screen.height}` : '—',
    viewport: `${window.innerWidth}×${window.innerHeight}`,
    uiLanguage: formatUiLanguage(resolvedLocale, i18nLanguage),
    browserLanguages: languages?.length
      ? languages.join(', ')
      : navigator.language
  };
}
