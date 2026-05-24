interface GoogleFedCmNavigator {
  brave?: unknown;
  userAgent?: string;
  userAgentData?: {
    brands?: readonly { brand: string }[];
  };
}

const CHROME_BRAND_PATTERN = /^(?:Google Chrome|Chrome)$/i;
const NON_CHROME_BRAND_PATTERN =
  /(?:Brave|Edge|Opera|Vivaldi|Samsung|DuckDuckGo)/i;
const NON_CHROME_UA_PATTERN =
  /\b(?:Edg|OPR|OPiOS|FxiOS|Firefox|CriOS|SamsungBrowser|YaBrowser|DuckDuckGo)\/|;\s*wv\)/i;

function isGoogleChromeForFedCm(
  navigatorLike: GoogleFedCmNavigator | undefined
): boolean {
  if (!navigatorLike || navigatorLike.brave != null) {
    return false;
  }

  const brands = navigatorLike.userAgentData?.brands;
  if (brands && brands.length > 0) {
    const hasChrome = brands.some((entry) =>
      CHROME_BRAND_PATTERN.test(entry.brand)
    );
    const hasNonChrome = brands.some((entry) =>
      NON_CHROME_BRAND_PATTERN.test(entry.brand)
    );

    return hasChrome && !hasNonChrome;
  }

  const userAgent = navigatorLike.userAgent ?? '';
  if (!/\bChrome\/\d+/i.test(userAgent) || /\bChromium\/\d+/i.test(userAgent)) {
    return false;
  }

  return !NON_CHROME_UA_PATTERN.test(userAgent);
}

export function shouldUseGoogleFedCm(): boolean {
  if (typeof navigator === 'undefined') {
    return false;
  }

  return isGoogleChromeForFedCm(navigator);
}
