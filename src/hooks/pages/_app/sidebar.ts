import { useState } from 'react';

export type SidebarHook = ReturnType<typeof useSidebar>;

export function useSidebar() {
  const [isOpen, setIsOpen] = useState(true);
  const toggleOpen = () => setIsOpen(!isOpen);

  return {
    isOpen,
    toggleOpen
  };
}
