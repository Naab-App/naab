import type { FileRouteTypes } from '@/routeTree.gen';
import type { Icon } from '@phosphor-icons/react';

type Route = FileRouteTypes['fullPaths'];

interface NavigationLinkChild {
  icon: Icon;
  label: string;
  href: Route;
}

export interface NavigationLinkData {
  icon: Icon;
  label: string;
  href?: Route;
  nestedLinks?: NavigationLinkChild[];
}
