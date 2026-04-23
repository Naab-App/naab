import type { Icon } from '@phosphor-icons/react';

export interface NavigationLinkChild {
  icon: Icon;
  label: string;
  href: string;
}

export interface NavigationLinkData {
  icon: Icon;
  label: string;
  href?: string;
  nestedLinks?: NavigationLinkChild[];
}
