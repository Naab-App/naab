import { generateAuthEnv } from './lib/auth-env.mjs';
import { formatEnvValue } from './lib/parse-env-file.mjs';

const { jwtPrivateKey, jwks } = generateAuthEnv();

process.stdout.write(`JWT_PRIVATE_KEY=${formatEnvValue(jwtPrivateKey)}`);
process.stdout.write('\n');
process.stdout.write(`JWKS=${formatEnvValue(jwks)}`);
process.stdout.write('\n');
