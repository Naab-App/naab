import * as React from 'react';

export function useClampSelectedIndex<TState extends { selectedIndex: number }>(
  isOpen: boolean,
  length: number,
  setState: React.Dispatch<React.SetStateAction<TState>>
) {
  React.useLayoutEffect(() => {
    if (!isOpen || length === 0) return;
    setState((prev) => {
      const nextIndex = Math.min(prev.selectedIndex, length - 1);

      return nextIndex === prev.selectedIndex
        ? prev
        : { ...prev, selectedIndex: nextIndex };
    });
  }, [isOpen, length, setState]);
}

function blockListKeyboardEvent(
  event: React.KeyboardEvent<HTMLDivElement>,
  onKeyboardNav: () => void
) {
  event.preventDefault();
  event.stopPropagation();
  onKeyboardNav();
}

export function handleOpenListKeyboard(
  event: React.KeyboardEvent<HTMLDivElement>,
  options: {
    itemCount: number;
    selectedIndex: number;
    setSelectedIndex: (next: number) => void;
    onConfirm: () => void;
    onDismiss: () => void;
    onKeyboardNav: () => void;
    confirmKeys?: ReadonlyArray<'Enter' | 'Tab'>;
  }
): boolean {
  const confirmKeys = options.confirmKeys ?? ['Enter'];
  const {
    itemCount,
    selectedIndex,
    setSelectedIndex,
    onConfirm,
    onDismiss,
    onKeyboardNav
  } = options;

  if (event.key === 'ArrowDown') {
    blockListKeyboardEvent(event, onKeyboardNav);
    setSelectedIndex(Math.min(selectedIndex + 1, Math.max(itemCount - 1, 0)));

    return true;
  }
  if (event.key === 'ArrowUp') {
    blockListKeyboardEvent(event, onKeyboardNav);
    setSelectedIndex(Math.max(selectedIndex - 1, 0));

    return true;
  }
  if (confirmKeys.includes(event.key as 'Enter' | 'Tab')) {
    blockListKeyboardEvent(event, onKeyboardNav);
    onConfirm();

    return true;
  }
  if (event.key === 'Escape') {
    blockListKeyboardEvent(event, onKeyboardNav);
    onDismiss();

    return true;
  }

  return false;
}
