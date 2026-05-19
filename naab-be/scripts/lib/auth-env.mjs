import {
  createPrivateKey,
  createPublicKey,
  generateKeyPairSync
} from 'node:crypto';

function stripOptionalEnvQuotes(value) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) {
    return '';
  }

  if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return trimmed.slice(1, -1);
    }
  }

  if (trimmed.startsWith("'") && trimmed.endsWith("'")) {
    return trimmed.slice(1, -1);
  }

  return trimmed;
}

function pemToMultiline(value) {
  const unquoted = stripOptionalEnvQuotes(value)
    .replace(/\\n/g, '\n')
    .replace(/\r\n/g, '\n')
    .trim();
  const match = /^-----BEGIN ([^-]+)-----\s+([A-Za-z0-9+/=\s]+?)\s+-----END \1-----$/.exec(
    unquoted
  );

  if (!match) {
    throw new Error('JWT_PRIVATE_KEY must be a PKCS8 PEM private key.');
  }

  const [, label, rawBody] = match;
  const body = rawBody.replace(/\s+/g, '');
  if (!body) {
    throw new Error('JWT_PRIVATE_KEY PEM body is empty.');
  }

  const lines = body.match(/.{1,64}/g) ?? [];

  return `-----BEGIN ${label}-----\n${lines.join('\n')}\n-----END ${label}-----`;
}

export function normalizePrivateKey(value) {
  const multiline = pemToMultiline(value);

  createPrivateKey(multiline);

  return multiline.replace(/\n/g, ' ');
}

export function deriveJwksFromPrivateKey(value) {
  const privateKey = createPrivateKey(pemToMultiline(value));
  const publicJwk = createPublicKey(privateKey).export({ format: 'jwk' });

  if (
    publicJwk.kty !== 'RSA' ||
    typeof publicJwk.n !== 'string' ||
    typeof publicJwk.e !== 'string'
  ) {
    throw new Error('JWT_PRIVATE_KEY must be an RSA private key.');
  }

  return JSON.stringify({
    keys: [
      {
        use: 'sig',
        kty: publicJwk.kty,
        n: publicJwk.n,
        e: publicJwk.e
      }
    ]
  });
}

function unescapeJsonStringLiterals(value) {
  return value.replace(/\\"/g, '"').replace(/\\\\/g, '\\');
}

export function normalizeJwksJsonInput(value) {
  const unquoted = stripOptionalEnvQuotes(value).trim();
  const candidates = [unquoted];

  if (unquoted.includes('\\"')) {
    candidates.push(unescapeJsonStringLiterals(unquoted));
  }

  let lastError = 'JWKS is not valid JSON.';

  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate);
    } catch (error) {
      lastError = `JWKS is not valid JSON: ${error instanceof Error ? error.message : String(error)}`;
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

  return {
    json: JSON.stringify(parsed),
    modulus: key.n
  };
}

export function generateAuthEnv() {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicExponent: 0x10001
  });
  const privatePem = privateKey.export({
    format: 'pem',
    type: 'pkcs8'
  });
  const publicJwk = publicKey.export({ format: 'jwk' });

  return {
    jwtPrivateKey: normalizePrivateKey(privatePem),
    jwks: JSON.stringify({
      keys: [
        {
          use: 'sig',
          kty: publicJwk.kty,
          n: publicJwk.n,
          e: publicJwk.e
        }
      ]
    })
  };
}

export function resolveAuthEnv({ jwtPrivateKey, jwks, allowGenerate = false }) {
  const hasPrivateKey = Boolean(stripOptionalEnvQuotes(jwtPrivateKey));
  const hasJwks = Boolean(stripOptionalEnvQuotes(jwks));

  if (hasPrivateKey) {
    let normalizedPrivateKey;
    let derivedJwks;

    try {
      normalizedPrivateKey = normalizePrivateKey(jwtPrivateKey);
      derivedJwks = deriveJwksFromPrivateKey(normalizedPrivateKey);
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

    return {
      jwtPrivateKey: normalizedPrivateKey,
      jwks: derivedJwks,
      generated: false,
      source
    };
  }

  if (allowGenerate) {
    return {
      ...generateAuthEnv(),
      generated: true,
      source: hasJwks
        ? 'generated-because-private-key-was-missing'
        : 'generated-missing-auth-env'
    };
  }

  throw new Error('JWT_PRIVATE_KEY is required to resolve Convex auth env.');
}
