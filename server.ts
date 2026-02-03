import { join } from 'node:path';

const distDir = join(import.meta.dir, 'dist');
const hostname = process.env.HOST || '0.0.0.0';
const port = Number(process.env.PORT || process.env.WEBSITES_PORT || 3000);
const apiBackend = process.env.API_BACKEND_URL || 'https://api.naab-app.com';

function isFileRequest(pathname: string) {
  const lastSegment = pathname.split('/').pop() || '';
  return lastSegment.includes('.');
}

async function proxyApiRequest(
  req: Request,
  pathname: string
): Promise<Response> {
  const url = new URL(req.url);
  const targetUrl = `${apiBackend}${pathname}${url.search}`;

  const headers = new Headers(req.headers);
  headers.delete('host');

  const proxyReq: RequestInit = {
    method: req.method,
    headers
  };

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    proxyReq.body = req.body;
    proxyReq.duplex = 'half';
  }

  const response = await fetch(targetUrl, proxyReq);

  const responseHeaders = new Headers(response.headers);
  responseHeaders.delete('transfer-encoding');

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: responseHeaders
  });
}

Bun.serve({
  hostname,
  port,
  fetch: async (req) => {
    const url = new URL(req.url);
    const pathname = decodeURIComponent(url.pathname);

    if (pathname.includes('..')) {
      return new Response('Bad Request', { status: 400 });
    }

    if (pathname.startsWith('/api/')) {
      return proxyApiRequest(req, pathname);
    }

    const requestedPath = pathname === '/' ? '/index.html' : pathname;
    const filePath = join(distDir, requestedPath);
    const file = Bun.file(filePath);

    if (await file.exists()) {
      return new Response(file);
    }

    if (!isFileRequest(pathname)) {
      return new Response(Bun.file(join(distDir, 'index.html')));
    }

    return new Response('Not Found', { status: 404 });
  }
});
