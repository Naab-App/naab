const CONVEX_ONLY_AUTH_ROUTE_PATTERNS = [
  '/sign-in',
  '/sign-up',
  '/verify-email',
  '/verify-otp',
  '/forgot-password',
  '/set-new-password',
  '/select-clinic',
  '/create-clinic',
  '/setup-status',
  '/oauth-callback'
] as const;

function normalizePathname(pathname: string): string {
  if (pathname !== '/' && pathname.endsWith('/')) {
    return pathname.slice(0, -1);
  }

  return pathname;
}

function matchPattern(pattern: string, pathname: string): boolean {
  const patternParts = pattern.split('/');
  const pathnameParts = pathname.split('/');

  if (patternParts.length !== pathnameParts.length) {
    return false;
  }

  for (let index = 0; index < patternParts.length; index += 1) {
    const patternPart = patternParts[index];
    if (patternPart?.startsWith('$')) {
      continue;
    }

    if (patternPart !== pathnameParts[index]) {
      return false;
    }
  }

  return true;
}

export function shouldUseLegacyBackendForPathname(pathname: string): boolean {
  const normalizedPathname = normalizePathname(pathname);

  return !CONVEX_ONLY_AUTH_ROUTE_PATTERNS.some((pattern) =>
    matchPattern(pattern, normalizedPathname)
  );
}

export function isConvexOnlyAuthPathname(pathname: string): boolean {
  return !shouldUseLegacyBackendForPathname(pathname);
}
