import {
  createPrivateKey,
  createPublicKey,
  generateKeyPairSync
} from 'node:crypto';
import { errorMessage } from './script-utils.mjs';
import { stripQuotes } from './parse-env-file.mjs';

function pemToMultiline(value) {
  const unquoted = stripQuotes(value).replace(/\\n/g, '\n').replace(/\r\n/g, '\n').trim();
  const match = /^-----BEGIN ([^-]+)-----\s+([A-Za-z0-9+/=\s]+?)\s+-----END \1-----$/.exec(unquoted);
  if (!match) throw new Error('JWT_PRIVATE_KEY must be a PKCS8 PEM private key.');
  const [, label, rawBody] = match;
  const body = rawBody.replace(/\s+/g, '');
  if (!body) throw new Error('JWT_PRIVATE_KEY PEM body is empty.');
  const lines = body.match(/.{1,64}/g) ?? [];
  return `-----BEGIN ${label}-----\n${lines.join('\n')}\n-----END ${label}-----`;
}

function sigJwks(jwk) {
  return JSON.stringify({ keys: [{ use: 'sig', kty: jwk.kty, n: jwk.n, e: jwk.e }] });
}

function assertRsaJwk(jwk) {
  if (jwk.kty !== 'RSA' || typeof jwk.n !== 'string' || typeof jwk.e !== 'string') {
    throw new Error('JWT_PRIVATE_KEY must be an RSA private key.');
  }
}

export function normalizePrivateKey(value) {
  const multiline = pemToMultiline(value);
  createPrivateKey(multiline);
  return multiline.replace(/\n/g, ' ');
}

export function deriveJwksFromPrivateKey(value) {
  const publicJwk = createPublicKey(createPrivateKey(pemToMultiline(value))).export({ format: 'jwk' });
  assertRsaJwk(publicJwk);
  return sigJwks(publicJwk);
}

export function normalizeJwksJsonInput(value) {
  const unquoted = stripQuotes(value).trim();
  const candidates = unquoted.includes('\\"')
    ? [unquoted, unquoted.replace(/\\"/g, '"').replace(/\\\\/g, '\\')]
    : [unquoted];
  let lastError = 'JWKS is not valid JSON.';
  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate);
    } catch (error) {
      lastError = `JWKS is not valid JSON: ${errorMessage(error)}`;
    }
  }
  throw new Error(lastError);
}

export function parseJwks(value) {
  const parsed = normalizeJwksJsonInput(value);
  const key = parsed.keys?.[0];
  if (!key || typeof key.n !== 'string' || key.n.length === 0) {
    throw new Error('JWKS must contain at least one RSA key with a modulus ("n").');
  }
  return { json: JSON.stringify(parsed), modulus: key.n };
}

export function generateAuthEnv() {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicExponent: 0x10001
  });
  return {
    jwtPrivateKey: normalizePrivateKey(privateKey.export({ format: 'pem', type: 'pkcs8' })),
    jwks: sigJwks(publicKey.export({ format: 'jwk' }))
  };
}

export function resolveAuthEnv({ jwtPrivateKey, jwks, allowGenerate = false }) {
  const hasPrivateKey = Boolean(stripQuotes(jwtPrivateKey));
  const hasJwks = Boolean(stripQuotes(jwks));

  if (!hasPrivateKey) {
    if (allowGenerate) {
      return {
        ...generateAuthEnv(),
        generated: true,
        source: hasJwks ? 'generated-because-private-key-was-missing' : 'generated-missing-auth-env'
      };
    }
    throw new Error('JWT_PRIVATE_KEY is required to resolve Convex auth env.');
  }

  try {
    const normalizedPrivateKey = normalizePrivateKey(jwtPrivateKey);
    const derivedJwks = deriveJwksFromPrivateKey(normalizedPrivateKey);
    const derivedModulus = parseJwks(derivedJwks).modulus;
    let source = 'derived-from-private-key';
    if (hasJwks) {
      try {
        const provided = parseJwks(jwks);
        source =
          provided.modulus === derivedModulus
            ? 'provided-jwks-matched-private-key'
            : 'provided-jwks-replaced-from-private-key';
      } catch {
        source = 'invalid-jwks-repaired-from-private-key';
      }
    }
    return { jwtPrivateKey: normalizedPrivateKey, jwks: derivedJwks, generated: false, source };
  } catch (error) {
    if (allowGenerate) {
      return {
        ...generateAuthEnv(),
        generated: true,
        source: 'generated-because-private-key-was-invalid'
      };
    }
    throw error;
  }
}
