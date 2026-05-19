import { parseArgs } from 'node:util';
import { parseJwks } from './lib/auth-env.mjs';

function normalizeSiteUrl(siteUrl) {
  const url = new URL(siteUrl);
  url.pathname = '/';
  url.search = '';
  url.hash = '';
  return url.toString().replace(/\/$/, '');
}

async function fetchText(url) {
  const response = await fetch(url, {
    headers: { accept: 'application/json' }
  });
  const body = await response.text();

  if (!response.ok) {
    throw new Error(
      `GET ${url} failed with ${response.status} ${response.statusText}: ${body.slice(0, 240)}`
    );
  }

  return body;
}

async function main() {
  const args = parseArgs({
    options: {
      'site-url': { type: 'string' },
      jwks: { type: 'string' },
      'skip-jwks-check': { type: 'boolean', default: false },
      'require-canonical-json': { type: 'boolean', default: false }
    }
  });

  const siteUrl = args.values['site-url'];
  const jwks = args.values.jwks;

  if (!siteUrl) {
    console.error('Missing --site-url');
    process.exit(1);
  }

  const siteOrigin = normalizeSiteUrl(siteUrl);
  const openIdUrl = `${siteOrigin}/.well-known/openid-configuration`;
  const skipJwksCheck = args.values['skip-jwks-check'];
  const requireCanonicalJson = args.values['require-canonical-json'];

  console.log(`Checking Convex site auth discovery at ${siteOrigin}`);

  const openIdBody = await fetchText(openIdUrl);
  let openIdConfig;
  try {
    openIdConfig = JSON.parse(openIdBody);
  } catch {
    throw new Error(`OpenID configuration at ${openIdUrl} is not valid JSON.`);
  }

  const issuer =
    typeof openIdConfig.issuer === 'string' ? openIdConfig.issuer : '';
  const normalizedIssuer = issuer.replace(/\/$/, '');
  if (normalizedIssuer !== siteOrigin) {
    throw new Error(
      `OpenID issuer mismatch: expected ${siteOrigin}, got ${issuer || '<missing>'}`
    );
  }

  if (skipJwksCheck) {
    console.log('Convex site OpenID discovery is healthy.');
    return;
  }

  const jwksUrl = `${siteOrigin}/.well-known/jwks.json`;
  const jwksBody = await fetchText(jwksUrl);
  const normalizedLiveJwks = parseJwks(jwksBody);
  const liveModulus = normalizedLiveJwks.modulus;

  if (
    requireCanonicalJson &&
    jwksBody.trim() !== normalizedLiveJwks.json
  ) {
    console.error(
      'JWKS endpoint is serving escaped or non-canonical JSON. Re-sync Convex function env JWKS.'
    );
    process.exit(1);
  }

  console.log('Convex site OpenID discovery and JWKS endpoints are healthy.');

  if (!jwks) {
    console.error('Missing --jwks (or pass --skip-jwks-check).');
    process.exit(1);
  }

  const expectedModulus = parseJwks(jwks).modulus;
  if (liveModulus !== expectedModulus) {
    console.error(
      'JWKS mismatch: convex-site is serving a different signing key than the deployment env.'
    );
    console.error(
      'Align GitHub secrets (JWT_PRIVATE_KEY/JWKS), S3 bootstrap/.env, and restart the EC2 Convex runtime.'
    );
    process.exit(1);
  }

  console.log('Live convex-site JWKS matches the deployment JWKS modulus.');
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
