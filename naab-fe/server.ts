import { join } from 'node:path';

const distDir = join(import.meta.dir, 'dist');
const hostname = process.env.HOST || '0.0.0.0';
const port = Number(process.env.PORT || process.env.WEBSITES_PORT || 3000);

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;
const SHORT_CACHE_SECONDS = 60 * 10;

function isHealthRequest(req: Request, pathname: string): boolean {
  return (
    (req.method === 'GET' || req.method === 'HEAD') &&
    (pathname === '/health' || pathname === '/health/')
  );
}

function createHealthResponse(req: Request): Response {
  return new Response(req.method === 'HEAD' ? null : 'ok', {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-cache, no-store, must-revalidate'
    }
  });
}

function isFileRequest(pathname: string) {
  const lastSegment = pathname.split('/').pop() || '';

  return lastSegment.includes('.');
}

function canUseBrotli(acceptEncoding: string): boolean {
  return /\bbr\b/i.test(acceptEncoding);
}

function canUseGzip(acceptEncoding: string): boolean {
  return /\bgzip\b/i.test(acceptEncoding);
}

function getCacheControl(pathname: string): string {
  if (pathname === '/index.html') {
    return 'no-cache, no-store, must-revalidate';
  }

  if (pathname === '/app-assets-manifest.json') {
    return 'no-cache, no-store, must-revalidate';
  }

  if (pathname === '/version.json') {
    return 'no-cache, no-store, must-revalidate';
  }

  if (pathname === '/asset-recovery.js') {
    return 'no-cache, no-store, must-revalidate';
  }

  if (pathname === '/manifest.json') {
    return 'public, max-age=0, must-revalidate';
  }

  if (pathname === '/sw.js' || pathname.startsWith('/workbox-')) {
    return 'no-cache';
  }

  if (pathname.startsWith('/assets/')) {
    return `public, max-age=${ONE_YEAR_SECONDS}, immutable`;
  }

  return `public, max-age=${SHORT_CACHE_SECONDS}`;
}

function resolveContentType(pathname: string): string {
  const contentType = Bun.file(pathname).type;

  return contentType || 'application/octet-stream';
}

async function resolveEncodedVariant(
  filePath: string,
  acceptEncoding: string
): Promise<null | { encoding: 'br' | 'gzip'; path: string }> {
  if (canUseBrotli(acceptEncoding)) {
    const brPath = `${filePath}.br`;
    const brFile = Bun.file(brPath);
    if (await brFile.exists()) {
      return { encoding: 'br', path: brPath };
    }
  }

  if (canUseGzip(acceptEncoding)) {
    const gzipPath = `${filePath}.gz`;
    const gzipFile = Bun.file(gzipPath);
    if (await gzipFile.exists()) {
      return { encoding: 'gzip', path: gzipPath };
    }
  }

  return null;
}

function createHeaders(options: {
  pathname: string;
  contentType: string;
  encoding?: 'br' | 'gzip';
}): Headers {
  const headers = new Headers();

  headers.set('Content-Type', options.contentType);
  headers.set('Cache-Control', getCacheControl(options.pathname));

  if (options.encoding) {
    headers.set('Content-Encoding', options.encoding);
    headers.set('Vary', 'Accept-Encoding');
  }

  return headers;
}

async function serveDistFile(
  pathname: string,
  acceptEncoding: string
): Promise<null | Response> {
  const filePath = join(distDir, pathname);
  const file = Bun.file(filePath);
  if (!(await file.exists())) {
    return null;
  }

  const contentType = resolveContentType(filePath);
  const encodedVariant = await resolveEncodedVariant(filePath, acceptEncoding);

  if (encodedVariant) {
    const encodedFile = Bun.file(encodedVariant.path);

    return new Response(encodedFile, {
      headers: createHeaders({
        pathname,
        contentType,
        encoding: encodedVariant.encoding
      })
    });
  }

  return new Response(file, {
    headers: createHeaders({
      pathname,
      contentType
    })
  });
}

Bun.serve({
  hostname,
  port,
  fetch: async (req) => {
    const url = new URL(req.url);

    if (isHealthRequest(req, url.pathname)) {
      return createHealthResponse(req);
    }

    let pathname = '';
    try {
      pathname = decodeURIComponent(url.pathname);
    } catch {
      return new Response('Bad Request', { status: 400 });
    }

    if (pathname.includes('..') || pathname.includes('\0')) {
      return new Response('Bad Request', { status: 400 });
    }

    const requestedPath = pathname === '/' ? '/index.html' : pathname;
    const acceptEncoding = req.headers.get('accept-encoding') || '';
    const directFileResponse = await serveDistFile(
      requestedPath,
      acceptEncoding
    );
    if (directFileResponse) {
      return directFileResponse;
    }

    if (!isFileRequest(pathname)) {
      const spaFallbackResponse = await serveDistFile(
        '/index.html',
        acceptEncoding
      );
      if (spaFallbackResponse) {
        return spaFallbackResponse;
      }
    }

    return new Response('Not Found', {
      status: 404,
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate'
      }
    });
  }
});
