import type { FileRouteTypes } from '@/routeTree.gen';
import type { Icon } from '@phosphor-icons/react';

type Route = FileRouteTypes['fullPaths'];

export interface NestedLink {
  icon: Icon;
  label: string;
  href: Route;
}
