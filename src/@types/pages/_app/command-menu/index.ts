import { LightningIcon } from '@phosphor-icons/react';

export type CommandMenuContextValue = {
  open: boolean;
  openMenu: () => void;
  closeMenu: () => void;
  toggleMenu: () => void;
};

export type CommandAction = {
  value: string;
  label: string;
  description?: string;
  icon: typeof LightningIcon;
  action?: () => void;
};
