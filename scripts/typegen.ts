import { $ } from 'bun';

import { readFile, writeFile } from 'node:fs/promises';

const OPENAPI_URL =
  process.env.OPENAPI_URL || 'http://localhost:5050/api/openapi.json';
const API_TYPES_PATH = './src/@types/generated/api.ts';
const PERMISSIONS_TYPES_PATH = './src/@types/generated/permissions.ts';

function extractPermissionsFromApiTypes(apiTypesContent: string): string[] {
  const match = apiTypesContent.match(
    /"\/api\/v1\/roles\/me\/permissions"[\s\S]*?permissions:\s*\(([^)]*)\)\[];/
  );

  if (!match) {
    throw new Error(
      'Could not locate permissions union in generated API types'
    );
  }

  const permissions = Array.from(match[1].matchAll(/"([^"]+)"/g)).map(
    ([, permission]) => permission
  );

  if (permissions.length === 0) {
    throw new Error('No permissions found in generated API types');
  }

  return permissions;
}

function buildPermissionsTypesFile(permissions: string[]): string {
  const serializedPermissions = permissions
    .map((permission) => `  '${permission}',`)
    .join('\n');

  return `import type { paths } from './api';

export type Permission =
  paths['/api/v1/roles/me/permissions']['get']['responses']['200']['content']['application/json']['permissions'][number];

export const ALL_PERMISSIONS = [
${serializedPermissions}
] as const satisfies readonly Permission[];
`;
}

try {
  await $`bunx openapi-typescript ${OPENAPI_URL} -o ${API_TYPES_PATH}`;

  const apiTypesContent = await readFile(API_TYPES_PATH, 'utf8');
  const permissions = extractPermissionsFromApiTypes(apiTypesContent);
  const permissionsTypesFile = buildPermissionsTypesFile(permissions);
  await writeFile(PERMISSIONS_TYPES_PATH, permissionsTypesFile, 'utf8');

  process.stdout.write('✅ Types generated successfully!\n');
} catch (error) {
  console.error('❌ Failed to generate types:', error);
  process.exit(1);
}
