const CONVEX_ONLY_AUTH_ROUTE_PATTERNS = [
  '/sign-in',
  '/sign-up',
  '/verify-email',
  '/verify-otp',
  '/forgot-password',
  '/set-new-password',
  '/select-clinic',
  '/create-clinic',
  '/oauth-callback'
] as const;

function normalizePathname(pathname: string): string {
  return pathname !== '/' && pathname.endsWith('/')
    ? pathname.slice(0, -1)
    : pathname;
}

function matchPattern(pattern: string, pathname: string): boolean {
  const patternParts = pattern.split('/');
  const pathnameParts = pathname.split('/');

  return (
    patternParts.length === pathnameParts.length &&
    patternParts.every(
      (part, index) => part.startsWith('$') || part === pathnameParts[index]
    )
  );
}

export function shouldUseLegacyBackendForPathname(pathname: string): boolean {
  const normalizedPathname = normalizePathname(pathname);

  return !CONVEX_ONLY_AUTH_ROUTE_PATTERNS.some((pattern) =>
    matchPattern(pattern, normalizedPathname)
  );
}
