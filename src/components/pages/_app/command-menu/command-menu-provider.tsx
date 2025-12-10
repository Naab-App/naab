import { type ReactNode, createContext, useContext } from 'react';

import type { CommandMenuContextValue } from '@/@types/pages/_app/command-menu';

import { CommandMenu } from './command-menu';
import { useCommandMenuProvider } from '@/hooks/pages/_app/command-menu/command-menu-provider';

export const CommandMenuContext = createContext<CommandMenuContextValue | null>(
  null
);

export function useCommandMenu() {
  const context = useContext(CommandMenuContext);
  if (!context) {
    throw new Error('useCommandMenu must be used within CommandMenuProvider');
  }
  return context;
}

export function CommandMenuProvider(props: { children: ReactNode }) {
  const provider = useCommandMenuProvider();

  return (
    <CommandMenuContext.Provider
      value={{
        open: provider.open,
        openMenu: provider.openMenu,
        closeMenu: provider.closeMenu,
        toggleMenu: provider.toggleMenu
      }}
    >
      {props.children}
      <CommandMenu open={provider.open} onOpenChange={provider.setOpen} />
    </CommandMenuContext.Provider>
  );
}
