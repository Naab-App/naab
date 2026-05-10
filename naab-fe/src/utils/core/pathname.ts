const DASHBOARD_PATH_ALIASES = new Set(['/', '/dashboard']);

const RELATED_ACTIVE_PATHS: Record<string, string[]> = {
  '/patients': ['/visits']
};

export function normalizePathname(pathname: string): string {
  if (pathname === '/') {
    return '/';
  }

  return pathname.replace(/\/+$/, '') || '/';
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

  if (current === target || current.startsWith(`${target}/`)) {
    return true;
  }

  return (
    RELATED_ACTIVE_PATHS[target]?.some(
      (relatedPathname) =>
        current === relatedPathname || current.startsWith(`${relatedPathname}/`)
    ) ?? false
  );
}
