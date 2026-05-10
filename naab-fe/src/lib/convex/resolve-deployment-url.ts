function isLoopbackHostname(hostname: string): boolean {
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '[::1]' ||
    hostname === '::1'
  );
}

/**
 * Uses the page hostname when env points at loopback, so phones and other LAN
 * clients reach the Convex dev/self-hosted process on this machine instead of
 * their own 127.0.0.1.
 */
export function resolveConvexDeploymentUrl(
  raw: string | undefined
): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) {
    return null;
  }
  if (typeof window === 'undefined') {
    return trimmed;
  }
  try {
    const u = new URL(trimmed);
    if (!isLoopbackHostname(u.hostname)) {
      return trimmed;
    }

    u.hostname = window.location.hostname;

    return u.href.replace(/\/+$/, '');
  } catch {
    return trimmed;
  }
}
