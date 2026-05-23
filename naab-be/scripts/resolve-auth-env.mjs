import { writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { resolveAuthEnv } from './lib/auth-env.mjs';
import { formatEnvKeyValue } from './lib/parse-env-file.mjs';
import { errorMessage, runMain } from './lib/script-utils.mjs';

runMain(() => {
  const {
    values: { out, 'allow-generate': allowGenerate }
  } = parseArgs({
    options: { out: { type: 'string' }, 'allow-generate': { type: 'boolean', default: false } }
  });

  try {
    const resolved = resolveAuthEnv({
      jwtPrivateKey: process.env.JWT_PRIVATE_KEY,
      jwks: process.env.JWKS,
      allowGenerate
    });
    const content = `JWT_PRIVATE_KEY=${formatEnvKeyValue('JWT_PRIVATE_KEY', resolved.jwtPrivateKey)}\nJWKS=${formatEnvKeyValue('JWKS', resolved.jwks)}\n`;
    if (out) {
      writeFileSync(out, content, 'utf8');
      console.log(`Resolved Convex auth env: ${resolved.source}.`);
    } else {
      process.stdout.write(content);
    }
  } catch (error) {
    console.error(errorMessage(error));
    process.exit(1);
  }
});
