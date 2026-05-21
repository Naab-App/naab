import { generateAuthEnv } from './lib/auth-env.mjs';
import { formatEnvValue, formatJsonEnvValue } from './lib/parse-env-file.mjs';

const { jwtPrivateKey, jwks } = generateAuthEnv();
process.stdout.write(
  `JWT_PRIVATE_KEY=${formatEnvValue(jwtPrivateKey)}\nJWKS=${formatJsonEnvValue(jwks)}\n`
);
