import { httpRouter } from 'convex/server';
import { httpAction } from './_generated/server';
import { auth } from './auth';
import {
  NAAB_BACKEND_BUILD,
  NAAB_BACKEND_VERSION
} from './lib/naabBackendVersion';

const http = httpRouter();

http.route({
  path: '/version',
  method: 'GET',
  handler: httpAction(async () => {
    const body = JSON.stringify({
      status: 'ok',
      service: 'naab-be-convex',
      version: NAAB_BACKEND_VERSION
    });
    return new Response(body, {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store'
      }
    });
  })
});

http.route({
  path: '/build',
  method: 'GET',
  handler: httpAction(async () => {
    const body = JSON.stringify({
      status: 'ok',
      service: 'naab-be-convex',
      build: NAAB_BACKEND_BUILD,
      version: NAAB_BACKEND_VERSION
    });
    return new Response(body, {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store'
      }
    });
  })
});

auth.addHttpRoutes(http);

export default http;
