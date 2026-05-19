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
    import.meta.env.VITE_CONVEX_KEEP_LAN_WS_ON_LOCALHOST_ORIGIN === 'true'
  );
}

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
      u.hostname = '127.0.0.1';

      return u.href.replace(/\/+$/, '');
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
