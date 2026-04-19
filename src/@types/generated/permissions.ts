import type { paths } from './api';

export type Permission =
  paths['/api/v1/roles/me/permissions']['get']['responses']['200']['content']['application/json']['permissions'][number];

