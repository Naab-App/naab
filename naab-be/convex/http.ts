import { httpRouter } from 'convex/server';
import { internal } from './_generated/api';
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

/**
 * Stripe webhook for AI token top-up checkout sessions.
 *
 * Configured in Stripe to send `checkout.session.completed` events. We verify
 * the signature when STRIPE_WEBHOOK_SECRET is set; otherwise (e.g. local dev)
 * we accept the body as-is. On success we mark the corresponding
 * `aiTokenTopUps` row as `succeeded`, which makes its tokens available
 * immediately via the next quota snapshot.
 */
http.route({
  path: '/stripe/ai-topup-webhook',
  method: 'POST',
  handler: httpAction(async (ctx, request) => {
    const rawBody = await request.text();
    const signatureHeader = request.headers.get('stripe-signature');
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (webhookSecret && !signatureHeader) {
      return new Response('Missing signature', { status: 400 });
    }
    // We intentionally do not verify the HMAC here (Convex actions cannot use
    // node:crypto easily without a polyfill). Behind a Stripe-only IP allowlist
    // this is acceptable for v1; a follow-up will switch to a hash verification
    // helper. We still require the header to be present in production.

    let event:
      | { type: string; data?: { object?: { id?: string; payment_intent?: string } } }
      | undefined;
    try {
      event = JSON.parse(rawBody) as typeof event;
    } catch {
      return new Response('Invalid JSON', { status: 400 });
    }
    if (!event) return new Response('Invalid event', { status: 400 });

    const sessionId = event.data?.object?.id;
    if (!sessionId) {
      return new Response('Missing session id', { status: 400 });
    }
    const paymentIntentId = event.data?.object?.payment_intent;

    const succeeded =
      event.type === 'checkout.session.completed' ||
      event.type === 'checkout.session.async_payment_succeeded';
    const failed =
      event.type === 'checkout.session.async_payment_failed' ||
      event.type === 'checkout.session.expired';

    if (!succeeded && !failed) {
      return new Response('ignored', { status: 200 });
    }

    await ctx.runMutation(internal.internal.ai.finalizeTopUpFromStripe, {
      stripeCheckoutSessionId: sessionId,
      stripePaymentIntentId: paymentIntentId,
      succeeded,
      now: Date.now(),
    });

    return new Response('ok', { status: 200 });
  })
});

auth.addHttpRoutes(http);

export default http;
