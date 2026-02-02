import type { paths } from './api';

type MyPermissionsResponse =
  paths['/api/v1/roles/me/permissions']['get']['responses']['200']['content']['application/json'];

export type Permission = MyPermissionsResponse['permissions'][number];
