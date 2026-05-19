import { writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { resolveAuthEnv } from './lib/auth-env.mjs';
import { formatEnvValue, formatJsonEnvValue } from './lib/parse-env-file.mjs';

const args = parseArgs({
  options: {
    out: { type: 'string' },
    'allow-generate': { type: 'boolean', default: false }
  }
});

try {
  const resolved = resolveAuthEnv({
    jwtPrivateKey: process.env.JWT_PRIVATE_KEY,
    jwks: process.env.JWKS,
    allowGenerate: args.values['allow-generate']
  });
  const content = [
    `JWT_PRIVATE_KEY=${formatEnvValue(resolved.jwtPrivateKey)}`,
    `JWKS=${formatJsonEnvValue(resolved.jwks)}`,
    ''
  ].join('\n');

  if (args.values.out) {
    writeFileSync(args.values.out, content, 'utf8');
    console.log(`Resolved Convex auth env: ${resolved.source}.`);
  } else {
    process.stdout.write(content);
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
