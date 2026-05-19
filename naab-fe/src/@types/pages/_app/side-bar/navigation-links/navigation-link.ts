import type { Icon } from '@phosphor-icons/react';

interface NavigationLinkChild {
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
