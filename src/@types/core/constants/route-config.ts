import type { PermissionRequirement } from '@/@types/common/permissions';
import type { FileRouteTypes } from '@/routeTree.gen';

export type Route = FileRouteTypes['fullPaths'];

export type RouteType =
  | 'guest'
  | 'public'
  | 'setup'
  | 'protected'
  | 'superAdmin';

export interface RouteConfig {
  type: RouteType;
  permission?: PermissionRequirement;
  permissionRedirectTo?: Route;
}
