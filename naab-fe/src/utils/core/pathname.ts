const DASHBOARD_PATH_ALIASES = new Set(['/', '/dashboard']);

const RELATED_ACTIVE_PATHS: Record<string, readonly string[]> = {
  '/patients': ['/visits']
};

function matchesPathPrefix(path: string, prefix: string): boolean {
  return path === prefix || path.startsWith(`${prefix}/`);
}

export function normalizePathname(pathname: string): string {
  const withoutTrailingSlashes = pathname.replace(/\/+$/, '');

  return withoutTrailingSlashes.length === 0 ? '/' : withoutTrailingSlashes;
}

export function isDashboardPath(pathname: string): boolean {
  return DASHBOARD_PATH_ALIASES.has(normalizePathname(pathname));
}

export function isRoutePathActive(
  currentPathname: string,
  targetPathname: string
): boolean {
  const current = normalizePathname(currentPathname);
  const target = normalizePathname(targetPathname);

  if (isDashboardPath(target)) {
    return isDashboardPath(current);
  }

  if (matchesPathPrefix(current, target)) {
    return true;
  }

  const relatedPaths = RELATED_ACTIVE_PATHS[target];
  if (!relatedPaths) {
    return false;
  }

  return relatedPaths.some((relatedPath) =>
    matchesPathPrefix(current, relatedPath)
  );
}
