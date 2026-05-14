import { Suspense, lazy, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { useHotkey } from '@tanstack/react-hotkeys';
import { useDialogsStore } from '@/stores/dialogs/store';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import {
  requestOpenCommandPalette,
  requestToggleCommandPalette
} from '@/utils/core/command-palette-open';

const CommandPalette = lazy(() =>
  import('@/components/core/command-palette/command-palette').then(
    (module) => ({
      default: module.CommandPalette
    })
  )
);

const UNMOUNT_AFTER_CLOSE_MS = 220;
const LETTER_OR_NUMBER_KEY_PATTERN = /^[\p{L}\p{N}]$/u;
const EDITABLE_SELECTOR =
  'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"], [role="searchbox"], [role="combobox"]';
const RESERVED_KEYS_SELECTOR = '[data-dms-reserved-keys]';

function getKeyboardEventTarget(event: KeyboardEvent) {
  if (event.target instanceof HTMLElement) {
    return event.target;
  }

  return document.activeElement instanceof HTMLElement
    ? document.activeElement
    : null;
}

function isEditableElement(element: HTMLElement | null) {
  if (!element) {
    return false;
  }

  return element.closest(EDITABLE_SELECTOR) !== null;
}

function isTypeToSearchKey(event: KeyboardEvent) {
  if (event.repeat) {
    return false;
  }

  const isAltGraph = event.getModifierState?.('AltGraph') ?? false;
  if (event.metaKey) {
    return false;
  }

  if (!isAltGraph && (event.ctrlKey || event.altKey)) {
    return false;
  }

  return LETTER_OR_NUMBER_KEY_PATTERN.test(event.key);
}

function isKeyReservedInDom(key: string) {
  const zones = document.querySelectorAll<HTMLElement>(RESERVED_KEYS_SELECTOR);
  const lowerKey = key.toLowerCase();
  for (const zone of zones) {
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
      if (event.isComposing) {
        return;
      }

      flushSync(() => {
        requestToggleCommandPalette();
      });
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

    if (!shouldMountPalette) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setShouldMountPalette(false);
    }, UNMOUNT_AFTER_CLOSE_MS);

    return () => window.clearTimeout(timeoutId);
  }, [isOpen, shouldMountPalette]);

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

      const target = getKeyboardEventTarget(event);
      if (isEditableElement(target)) {
        return;
      }

      if (!isTypeToSearchKey(event)) {
        return;
      }

      if (isKeyReservedInDom(event.key)) {
        return;
      }

      const didOpen = requestOpenCommandPalette({ initialQuery: event.key });
      if (!didOpen) {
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

  return (
    <Suspense fallback={null}>
      <CommandPalette />
    </Suspense>
  );
}
