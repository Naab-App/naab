export interface ClientEnvironmentSummary {
  os: string;
  browser: string;
  dateTime: string;
  timeZone: string;
  pageUrl: string;
  screen: string;
  viewport: string;
  uiLanguage: string;
  browserLanguages: string;
}

interface NavigatorUserAgentData {
  platform?: string;
  brands?: readonly { brand: string; version: string }[];
}

function getNavigatorUserAgentData(): NavigatorUserAgentData | undefined {
  return (navigator as Navigator & { userAgentData?: NavigatorUserAgentData })
    .userAgentData;
}

function getOsSummary(): string {
  const ud = getNavigatorUserAgentData();
  if (ud?.platform && ud.platform.trim().length > 0) {
    return ud.platform;
  }

  const ua = navigator.userAgent;
  if (/Windows NT/i.test(ua)) {
    return 'Windows';
  }
  if (/Mac OS X|Macintosh/i.test(ua)) {
    return 'macOS';
  }
  if (/CrOS/i.test(ua)) {
    return 'Chrome OS';
  }
  if (/Android/i.test(ua)) {
    return 'Android';
  }
  if (/iPhone|iPad|iPod/i.test(ua)) {
    return 'iOS';
  }
  if (/Linux/i.test(ua)) {
    return 'Linux';
  }

  return typeof navigator.platform === 'string' && navigator.platform.length > 0
    ? navigator.platform
    : '—';
}

function getBrowserSummary(): string {
  const ud = getNavigatorUserAgentData();
  if (ud?.brands?.length) {
    const filtered = ud.brands.filter(
      (b) =>
        !/^Not$/i.test(b.brand) &&
        b.brand !== 'Not;A=Brand' &&
        !/^Chromium$/i.test(b.brand)
    );
    const list = filtered.length > 0 ? filtered : ud.brands;

    return list.map((b) => `${b.brand} ${b.version}`).join(', ');
  }

  const ua = navigator.userAgent;
  if (ua.includes('Firefox/')) {
    const match = /Firefox\/(\d+)/.exec(ua);

    return match ? `Firefox ${match[1]}` : 'Firefox';
  }
  if (
    ua.includes('Safari/') &&
    !ua.includes('Chrome') &&
    !ua.includes('Chromium')
  ) {
    const match = /Version\/([\d.]+)/.exec(ua);

    return match ? `Safari ${match[1]}` : 'Safari';
  }

  return ua.length > 160 ? `${ua.slice(0, 157)}…` : ua;
}

function formatUiLanguage(
  resolvedLocale: string,
  i18nLanguage: string
): string {
  try {
    const primary = i18nLanguage.split('-')[0] ?? i18nLanguage;
    const display = new Intl.DisplayNames([resolvedLocale], {
      type: 'language'
    }).of(primary);
    if (display) {
      return `${display} (${i18nLanguage})`;
    }
  } catch {
    void 0;
  }

  return i18nLanguage;
}

export function buildClientEnvironmentSummary(
  resolvedLocale: string,
  i18nLanguage: string
): ClientEnvironmentSummary {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '—';

  const dateTime = new Intl.DateTimeFormat(resolvedLocale, {
    dateStyle: 'full',
    timeStyle: 'long'
  }).format(new Date());

  const scr =
    typeof globalThis.screen !== 'undefined' ? globalThis.screen : null;
  const screenW = scr ? String(scr.width) : '—';
  const screenH = scr ? String(scr.height) : '—';
  const screenDimensions = `${screenW}×${screenH}`;

  const viewport = `${String(window.innerWidth)}×${String(window.innerHeight)}`;

  const browserLanguages =
    navigator.languages?.length && navigator.languages.length > 0
      ? navigator.languages.join(', ')
      : navigator.language;

  return {
    os: getOsSummary(),
    browser: getBrowserSummary(),
    dateTime,
    timeZone,
    pageUrl: window.location.href,
    screen: screenDimensions,
    viewport,
    uiLanguage: formatUiLanguage(resolvedLocale, i18nLanguage),
    browserLanguages
  };
}
