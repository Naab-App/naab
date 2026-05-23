import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { parseJwks } from './lib/auth-env.mjs';
import { parseEnvFile } from './lib/parse-env-file.mjs';
import { projectRootFrom, runMain } from './lib/script-utils.mjs';

function normalizeSiteUrl(siteUrl) {
  const url = new URL(siteUrl);
  url.pathname = '/';
  url.search = '';
  url.hash = '';
  return url.toString().replace(/\/$/, '');
}

async function fetchText(url) {
  const response = await fetch(url, { headers: { accept: 'application/json' } });
  const body = await response.text();
  if (!response.ok) {
    throw new Error(`GET ${url} failed with ${response.status} ${response.statusText}: ${body.slice(0, 240)}`);
  }
  return body;
}

runMain(async () => {
  const { values } = parseArgs({
    options: {
      'site-url': { type: 'string' },
      'env-file': { type: 'string' },
      jwks: { type: 'string' },
      'skip-jwks-check': { type: 'boolean', default: false },
      'require-canonical-json': { type: 'boolean', default: false }
    }
  });

  let siteUrl = values['site-url'];
  let jwks = values.jwks;

  if (values['env-file']) {
    const projectRoot = projectRootFrom(import.meta.url);
    const envPath = path.resolve(projectRoot, values['env-file']);
    let envContent;
    try {
      envContent = await readFile(envPath, 'utf8');
    } catch {
      console.error(`Could not read ${path.relative(projectRoot, envPath)}.`);
      process.exit(1);
    }

    const env = parseEnvFile(envContent);
    siteUrl ??= env.get('CONVEX_SITE_URL') ?? env.get('CONVEX_SITE_ORIGIN');
    jwks ??= env.get('JWKS');
  }

  if (!siteUrl) {
    console.error('Missing --site-url (or set CONVEX_SITE_URL in --env-file).');
    process.exit(1);
  }

  const siteOrigin = normalizeSiteUrl(siteUrl);
  const openIdUrl = `${siteOrigin}/.well-known/openid-configuration`;
  console.log(`Checking Convex site auth discovery at ${siteOrigin}`);

  let openIdConfig;
  try {
    openIdConfig = JSON.parse(await fetchText(openIdUrl));
  } catch {
    throw new Error(`OpenID configuration at ${openIdUrl} is not valid JSON.`);
  }

  const issuer = typeof openIdConfig.issuer === 'string' ? openIdConfig.issuer : '';
  if (issuer.replace(/\/$/, '') !== siteOrigin) {
    throw new Error(`OpenID issuer mismatch: expected ${siteOrigin}, got ${issuer || '<missing>'}`);
  }

  if (values['skip-jwks-check']) {
    console.log('Convex site OpenID discovery is healthy.');
    return;
  }

  const jwksBody = await fetchText(`${siteOrigin}/.well-known/jwks.json`);
  const normalizedLiveJwks = parseJwks(jwksBody);
  if (values['require-canonical-json'] && jwksBody.trim() !== normalizedLiveJwks.json) {
    console.error('JWKS endpoint is serving escaped or non-canonical JSON. Re-sync Convex function env JWKS.');
    process.exit(1);
  }

  console.log('Convex site OpenID discovery and JWKS endpoints are healthy.');

  if (!jwks) {
    console.error('Missing --jwks (or set JWKS in --env-file, or pass --skip-jwks-check).');
    process.exit(1);
  }

  if (normalizedLiveJwks.modulus !== parseJwks(jwks).modulus) {
    console.error('JWKS mismatch: convex-site is serving a different signing key than the deployment env.');
    console.error('Align GitHub secrets (JWT_PRIVATE_KEY/JWKS), S3 bootstrap/.env, and restart the EC2 Convex runtime.');
    process.exit(1);
  }

  console.log('Live convex-site JWKS matches the deployment JWKS modulus.');
});
