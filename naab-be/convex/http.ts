import { httpRouter } from 'convex/server';
import { httpAction } from './_generated/server';
import { auth } from './auth';
import { NAAB_BACKEND_VERSION } from './lib/naabBackendVersion';

const http = httpRouter();

const JSON_NO_STORE_HEADERS = {
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store'
} as const;

http.route({
  path: '/version',
  method: 'GET',
  handler: httpAction(async () => {
    return new Response(
      JSON.stringify({
        status: 'ok',
        service: 'naab-be-convex',
        version: NAAB_BACKEND_VERSION
      }),
      { status: 200, headers: JSON_NO_STORE_HEADERS }
    );
  })
});

auth.addHttpRoutes(http);

export default http;
