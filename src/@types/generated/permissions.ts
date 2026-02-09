import type { paths } from './api';

type MyPermissionsResponse =
  paths['/api/v1/roles/me/permissions']['get']['responses']['200']['content']['application/json'];

type ApiPermission = MyPermissionsResponse['permissions'][number];

export type Permission =
  | ApiPermission
  | `allergies:${'create' | 'read' | 'update' | 'delete'}`
  | `visits:${'create' | 'read' | 'update' | 'delete'}`;
