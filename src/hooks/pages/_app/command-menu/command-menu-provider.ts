import { useCallback, useEffect, useState } from 'react';

export function useCommandMenuProvider() {
  const [open, setOpen] = useState(false);

  const openMenu = useCallback(() => setOpen(true), []);
  const closeMenu = useCallback(() => setOpen(false), []);
  const toggleMenu = useCallback(() => setOpen((current) => !current), []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const isModKey = event.altKey;
      const isCmdkPressed = event.key.toLowerCase() === 'k' && isModKey;

      if (isCmdkPressed) {
        event.preventDefault();
        toggleMenu();
      }

      if (event.key === 'Escape') {
        closeMenu();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [closeMenu, toggleMenu]);

  return {
    open,
    setOpen,
    openMenu,
    closeMenu,
    toggleMenu
  };
}
