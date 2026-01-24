import { join } from 'node:path';

const distDir = join(import.meta.dir, 'dist');
const hostname = process.env.HOST || '0.0.0.0';
const port = Number(process.env.PORT || process.env.WEBSITES_PORT || 3000);

function isFileRequest(pathname: string) {
  const lastSegment = pathname.split('/').pop() || '';
  return lastSegment.includes('.');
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
  },
});
