function isLoopbackHostname(hostname: string): boolean {
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '[::1]' ||
    hostname === '::1'
  );
}

function isRfc1918Ipv4(hostname: string): boolean {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(hostname);
  if (!m) {
    return false;
  }
  const a = Number(m[1]);
  const b = Number(m[2]);
  if ([a, b, Number(m[3]), Number(m[4])].some((x) => x > 255)) {
    return false;
  }

  return (
    a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)
  );
}

function keepLanDeploymentOriginOnLoopbackPage(): boolean {
  return (
    typeof import.meta !== 'undefined' &&
    import.meta.env?.VITE_CONVEX_KEEP_LAN_WS_ON_LOCALHOST_ORIGIN === 'true'
  );
}

/**
 * Uses the page hostname when env points at loopback, so phones and other LAN
 * clients reach the Convex dev/self-hosted process on this machine instead of
 * their own 127.0.0.1.
 *
 * When the env URL uses a LAN IP (RFC1918) but the SPA is opened on loopback,
 * Chromium's Private Network Access can block WebSocket upgrades to `192.168.*`
 * from a `localhost` document. In the common case — Convex publishes the same
 * port on loopback (`docker -p 3210:3210`) — rewriting the deployment host to
 * `127.0.0.1` fixes stalled `…/sync` connections (1006 reconnect loops).
 * Set `VITE_CONVEX_KEEP_LAN_WS_ON_LOCALHOST_ORIGIN=true` if the Convex API
 * really runs on another machine and must stay on the LAN hostname.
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
    const pageHost = window.location.hostname;

    if (
      !keepLanDeploymentOriginOnLoopbackPage() &&
      isLoopbackHostname(pageHost) &&
      isRfc1918Ipv4(u.hostname)
    ) {
      const next = new URL(u.href);
      next.hostname = '127.0.0.1';

      return next.href.replace(/\/+$/, '');
    }

    if (!isLoopbackHostname(u.hostname)) {
      return trimmed;
    }

    u.hostname = pageHost;

    return u.href.replace(/\/+$/, '');
  } catch {
    return trimmed;
  }
}
