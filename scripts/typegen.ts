import { $ } from 'bun';

const OPENAPI_URL =
  process.env.OPENAPI_URL || 'http://localhost:5050/api/openapi.json';

try {
  await $`bunx openapi-typescript ${OPENAPI_URL} -o ./src/@types/generated/api.ts`;
  process.stdout.write('✅ Types generated successfully!\n');
} catch (error) {
  console.error('❌ Failed to generate types:', error);
  process.exit(1);
}
