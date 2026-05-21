import type { Icon } from '@phosphor-icons/react';
import type { FileRouteTypes } from '@/routeTree.gen';

type Route = FileRouteTypes['fullPaths'];

export interface NestedLink {
  icon: Icon;
  label: string;
  href: Route;
}
