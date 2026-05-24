import { useEffect, useState } from 'react';
import { useHotkey } from '@tanstack/react-hotkeys';
import { CommandPalette } from '@/components/core/command-palette/command-palette';
import { useDialogsStore } from '@/stores/dialogs/store';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import {
  requestOpenCommandPalette,
  requestToggleCommandPalette
} from '@/utils/core/command-palette/open';

const UNMOUNT_AFTER_CLOSE_MS = 220;
const LETTER_OR_NUMBER_KEY_PATTERN = /^[\p{L}\p{N}]$/u;
const EDITABLE_SELECTOR =
  'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"], [role="searchbox"], [role="combobox"]';
const RESERVED_KEYS_SELECTOR = '[data-dms-reserved-keys]';

function getKeyboardTarget(event: KeyboardEvent): HTMLElement | null {
  if (event.target instanceof HTMLElement) {
    return event.target;
  }

  return document.activeElement instanceof HTMLElement
    ? document.activeElement
    : null;
}

function isLetterOrNumberKey(event: KeyboardEvent) {
  if (event.repeat || event.metaKey) {
    return false;
  }

  const altGraph = event.getModifierState('AltGraph');
  if (!altGraph && (event.ctrlKey || event.altKey)) {
    return false;
  }

  return LETTER_OR_NUMBER_KEY_PATTERN.test(event.key);
}

function isDomKeyReserved(key: string) {
  const lowerKey = key.toLowerCase();
  for (const zone of document.querySelectorAll<HTMLElement>(
    RESERVED_KEYS_SELECTOR
  )) {
    const reserved =
      zone.dataset.dmsReservedKeys?.toLowerCase().split(',') ?? [];
    if (reserved.includes(lowerKey)) {
      return true;
    }
  }

  return false;
}

export function CommandPaletteManager() {
  const isOpen = useDialogsStore((state) => state.isOpen('commandPalette'));
  const [shouldMountPalette, setShouldMountPalette] = useState(isOpen);

  useHotkey(
    'Mod+K',
    (event: KeyboardEvent) => {
      if (!event.isComposing) {
        requestToggleCommandPalette();
      }
    },
    {
      preventDefault: true,
      stopPropagation: true,
      ignoreInputs: false
    }
  );

  useHotkey(
    'Escape',
    (event: KeyboardEvent) => {
      const dialogsStore = useDialogsStore.getState();
      if (!dialogsStore.isOpen('commandPalette')) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      dialogsStore.close('commandPalette');
    },
    {
      enabled: isOpen,
      preventDefault: true,
      stopPropagation: true,
      requireReset: false,
      ignoreInputs: false,
      conflictBehavior: 'allow'
    }
  );

  useEffect(() => {
    if (isOpen) {
      setShouldMountPalette(true);

      return;
    }

    const timeoutId = window.setTimeout(() => {
      setShouldMountPalette(false);
    }, UNMOUNT_AFTER_CLOSE_MS);

    return () => window.clearTimeout(timeoutId);
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) {
        return;
      }

      if (
        !useUserPreferencesStore.getState().appearance.openCommandPaletteOnType
      ) {
        return;
      }

      const target = getKeyboardTarget(event);
      if (
        target?.closest(EDITABLE_SELECTOR) ||
        !isLetterOrNumberKey(event) ||
        isDomKeyReserved(event.key)
      ) {
        return;
      }

      if (!requestOpenCommandPalette({ initialQuery: event.key })) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
    };

    document.addEventListener('keydown', handleKeyDown, { capture: true });

    return () => {
      document.removeEventListener('keydown', handleKeyDown, { capture: true });
    };
  }, []);

  if (!shouldMountPalette) {
    return null;
  }

  return <CommandPalette />;
}
