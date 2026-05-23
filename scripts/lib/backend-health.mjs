export const DEFAULT_BACKEND_PORT = 3210;
export const HEALTH_TIMEOUT_MS = 120_000;
export const HEALTH_POLL_MS = 500;
export const HEALTH_FETCH_TIMEOUT_MS = 2500;

export function getBackendUrl(env, fallbackPort = DEFAULT_BACKEND_PORT) {
  return (
    env.CONVEX_SELF_HOSTED_URL ||
    env.CONVEX_CLOUD_ORIGIN ||
    `http://127.0.0.1:${fallbackPort}`
  );
}

export function isLocalHostname(hostname) {
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '[::1]' ||
    hostname === '::1'
  );
}

export function isLocalBackendUrl(url) {
  try {
    return isLocalHostname(new URL(url).hostname);
  } catch {
    return true;
  }
}

export async function isBackendHealthy(baseUrl) {
  const versionUrl = `${baseUrl.replace(/\/$/, '')}/version`;

  try {
    const response = await fetch(versionUrl, {
      signal: AbortSignal.timeout(HEALTH_FETCH_TIMEOUT_MS)
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function waitForBackendHealthy(
  baseUrl,
  timeoutMs = HEALTH_TIMEOUT_MS,
  pollMs = HEALTH_POLL_MS
) {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    if (await isBackendHealthy(baseUrl)) {
      return true;
    }

    await new Promise((resolve) => setTimeout(resolve, pollMs));
  }

  return false;
}
