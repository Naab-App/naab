interface BrowserBrand {
  brand: string;
  version?: string;
}

interface GoogleFedCmNavigator {
  brave?: unknown;
  userAgent?: string;
  userAgentData?: {
    brands?: readonly BrowserBrand[];
  };
}

const CHROME_BRAND_PATTERN = /^(?:Google Chrome|Chrome)$/i;
const NON_CHROME_BRAND_PATTERNS = [
  /Brave/i,
  /Edge/i,
  /Opera/i,
  /Vivaldi/i,
  /Samsung/i,
  /DuckDuckGo/i
] as const;

const NON_CHROME_USER_AGENT_PATTERNS = [
  /\bEdg\//i,
  /\bOPR\//i,
  /\bOPiOS\//i,
  /\bFxiOS\//i,
  /\bFirefox\//i,
  /\bCriOS\//i,
  /\bSamsungBrowser\//i,
  /\bYaBrowser\//i,
  /\bDuckDuckGo\//i,
  /;\s*wv\)/i
] as const;

function hasBraveMarker(navigatorLike: GoogleFedCmNavigator): boolean {
  return navigatorLike.brave !== undefined && navigatorLike.brave !== null;
}

function hasNonChromeBrand(brands: readonly BrowserBrand[]): boolean {
  return brands.some((brand) =>
    NON_CHROME_BRAND_PATTERNS.some((pattern) => pattern.test(brand.brand))
  );
}

function hasChromeBrand(brands: readonly BrowserBrand[]): boolean {
  return brands.some((brand) => CHROME_BRAND_PATTERN.test(brand.brand));
}

export function isGoogleChromeForFedCm(
  navigatorLike: GoogleFedCmNavigator | undefined
): boolean {
  if (!navigatorLike || hasBraveMarker(navigatorLike)) {
    return false;
  }

  const brands = navigatorLike.userAgentData?.brands;
  if (brands && brands.length > 0) {
    return hasChromeBrand(brands) && !hasNonChromeBrand(brands);
  }

  const userAgent = navigatorLike.userAgent ?? '';
  if (!/\bChrome\/\d+/i.test(userAgent) || /\bChromium\/\d+/i.test(userAgent)) {
    return false;
  }

  return !NON_CHROME_USER_AGENT_PATTERNS.some((pattern) =>
    pattern.test(userAgent)
  );
}

export function shouldUseGoogleFedCm(): boolean {
  if (typeof navigator === 'undefined') {
    return false;
  }

  return isGoogleChromeForFedCm(navigator);
}
