const PRECONNECT_REL = 'preconnect';
const DNS_PREFETCH_REL = 'dns-prefetch';

export function getConnectionWarmupOrigin(url: string): string | null {
  try {
    const parsedUrl = new URL(url);

    if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
      return null;
    }

    return parsedUrl.origin;
  } catch {
    return null;
  }
}

export function buildDnsPrefetchHref(origin: string): string {
  return `//${new URL(origin).hostname}`;
}

function ensureWarmupLink(options: {
  rel: 'preconnect' | 'dns-prefetch';
  href: string;
  crossorigin?: boolean;
}) {
  if (typeof document === 'undefined') {
    return;
  }

  const selector = `link[rel="${options.rel}"][href="${options.href}"]`;
  if (document.head.querySelector(selector)) {
    return;
  }

  const link = document.createElement('link');
  link.rel = options.rel;
  link.href = options.href;

  if (options.crossorigin) {
    link.crossOrigin = 'anonymous';
  }

  document.head.appendChild(link);
}

export function warmConnection(url: string) {
  const origin = getConnectionWarmupOrigin(url);
  if (!origin) {
    return;
  }

  ensureWarmupLink({
    rel: DNS_PREFETCH_REL,
    href: buildDnsPrefetchHref(origin)
  });
  ensureWarmupLink({
    rel: PRECONNECT_REL,
    href: origin,
    crossorigin: true
  });
}
