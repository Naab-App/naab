import { type PropsWithChildren, useCallback, useEffect, useRef } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion
} from 'motion/react';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { useSwipeToDismiss } from '@/hooks/common/use-swipe-to-dismiss';
import { useDialogsStore } from '@/stores/dialogs/store';
import { useUserPreferencesStore } from '@/stores/user-preferences';

const INSTANT_TRANSITION = { duration: 0 } as const;

const OVERLAY_ANIMATION = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.15, ease: 'easeInOut' as const }
};

const REDUCED_OVERLAY_ANIMATION = {
  initial: { opacity: 1 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: INSTANT_TRANSITION
};

const CONTENT_ANIMATION = {
  initial: { opacity: 0, scale: 0.99 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.95 },
  transition: { duration: 0.15, ease: 'easeInOut' as const }
};

const REDUCED_CONTENT_ANIMATION = {
  initial: { opacity: 1, scale: 1 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 1 },
  transition: INSTANT_TRANSITION
};

const CONTENT_ANIMATION_MOBILE = {
  initial: { opacity: 0, y: '100%' },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: '100%' },
  transition: { duration: 0.2, ease: 'easeOut' as const }
};

const REDUCED_CONTENT_ANIMATION_MOBILE = {
  initial: { opacity: 1, y: 0 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 0 },
  transition: INSTANT_TRANSITION
};

const COMMAND_PALETTE_DIALOG_ID = 'command-palette';
const LETTER_OR_NUMBER_KEY_PATTERN = /^[\p{L}\p{N}]$/u;
const EDITABLE_SELECTOR =
  'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"], [role="searchbox"], [role="combobox"]';
const BLOCKING_DIALOG_SELECTOR =
  '[data-dms-dialog-open="true"], [data-slot="steps-dialog-content"], [data-slot="dialog-stack-content"], [role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"]';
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

function hasOpenBlockingDialogInDom() {
  const dialogElements = Array.from(
    document.querySelectorAll<HTMLElement>(BLOCKING_DIALOG_SELECTOR)
  );

  return dialogElements.some((element) => {
    if (element.closest('[data-dms-command-palette-root="true"]')) {
      return false;
    }

    return element.getClientRects().length > 0;
  });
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

function usePaletteReducedMotion() {
  const systemReducedMotion = useReducedMotion();
  const appReduceMotion = useUserPreferencesStore(
    (s) => s.appearance.reduceMotion
  );

  return !!(appReduceMotion || systemReducedMotion);
}

export function CommandPaletteLayout(props: PropsWithChildren) {
  const { isMobile } = useBreakpoint();
  const isOpen = useDialogsStore((state) => state.isOpen('commandPalette'));
  const closeFn = useDialogsStore((state) => state.close);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const paletteReducedMotion = usePaletteReducedMotion();

  const close = useCallback(() => closeFn('commandPalette'), [closeFn]);

  useEffect(() => {
    const { registerDialog, unregisterDialog } = useDialogsStore.getState();
    if (isOpen) {
      registerDialog(COMMAND_PALETTE_DIALOG_ID, close);
    } else {
      unregisterDialog(COMMAND_PALETTE_DIALOG_ID);
    }

    return () => {
      unregisterDialog(COMMAND_PALETTE_DIALOG_ID);
    };
  }, [isOpen, close]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) {
        return;
      }

      const dialogsStore = useDialogsStore.getState();
      const isKShortcut =
        (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k';
      if (isKShortcut) {
        event.preventDefault();
        event.stopPropagation();

        if (dialogsStore.isOpen('commandPalette')) {
          dialogsStore.close('commandPalette');

          return;
        }

        if (dialogsStore.hasOpenDialogs()) {
          dialogsStore.closeAll();
        }

        dialogsStore.open('commandPalette');

        return;
      }

      if (event.key === 'Escape' && dialogsStore.isOpen('commandPalette')) {
        event.preventDefault();
        event.stopPropagation();
        dialogsStore.close('commandPalette');

        return;
      }

      if (
        !useUserPreferencesStore.getState().appearance.openCommandPaletteOnType
      ) {
        return;
      }

      if (dialogsStore.isOpen('commandPalette')) {
        return;
      }

      const target = getKeyboardEventTarget(event);
      if (isEditableElement(target)) {
        return;
      }

      if (!isTypeToSearchKey(event)) {
        return;
      }

      if (hasOpenBlockingDialogInDom()) {
        return;
      }

      if (isKeyReservedInDom(event.key)) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      dialogsStore.open('commandPalette', { initialQuery: event.key });
    };

    document.addEventListener('keydown', handleKeyDown, { capture: true });

    return () => {
      document.removeEventListener('keydown', handleKeyDown, { capture: true });
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!contentRef.current) return;
      if (!contentRef.current.contains(event.target as Node)) {
        close();
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [isOpen, close]);

  const motionValue = useMotionValue(0);
  const { dragProps } = useSwipeToDismiss({
    direction: 'down',
    onDismiss: close,
    disabled: !isMobile || paletteReducedMotion
  });

  const overlay = paletteReducedMotion
    ? REDUCED_OVERLAY_ANIMATION
    : OVERLAY_ANIMATION;

  const overlayClassName = paletteReducedMotion
    ? 'fixed inset-0 bg-black/40 pointer-events-auto'
    : 'fixed inset-0 bg-black/40 backdrop-blur-[2px] pointer-events-auto';

  if (isMobile) {
    const mobileContent = paletteReducedMotion
      ? REDUCED_CONTENT_ANIMATION_MOBILE
      : CONTENT_ANIMATION_MOBILE;

    return (
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 pointer-events-none">
            <motion.div
              className={overlayClassName}
              onClick={close}
              initial={overlay.initial}
              animate={overlay.animate}
              exit={overlay.exit}
              transition={overlay.transition}
            />
            <motion.div
              className="fixed inset-x-0 bottom-0 bg-background-base max-h-[85dvh] overflow-hidden rounded-t-2xl border-t border-border-default shadow-2xl pointer-events-auto"
              data-dms-command-palette-root="true"
              initial={mobileContent.initial}
              animate={mobileContent.animate}
              exit={mobileContent.exit}
              transition={mobileContent.transition}
              style={paletteReducedMotion ? undefined : { y: motionValue }}
              {...(paletteReducedMotion ? {} : dragProps)}
              role="dialog"
              aria-modal="true"
              aria-label="Command Palette"
              ref={contentRef}
            >
              <div className="flex w-full flex-col">{props.children}</div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    );
  }

  const desktopContent = paletteReducedMotion
    ? REDUCED_CONTENT_ANIMATION
    : CONTENT_ANIMATION;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 pointer-events-none">
          <motion.div
            className={overlayClassName}
            onClick={close}
            initial={overlay.initial}
            animate={overlay.animate}
            exit={overlay.exit}
            transition={overlay.transition}
          />
          <div className="fixed inset-0 flex items-start justify-center pt-[20vh] pointer-events-none">
            <motion.div
              className="bg-background-base w-full max-w-2xl overflow-hidden rounded-3xl border border-border-default shadow-2xl pointer-events-auto"
              data-dms-command-palette-root="true"
              initial={desktopContent.initial}
              animate={desktopContent.animate}
              exit={desktopContent.exit}
              transition={desktopContent.transition}
              role="dialog"
              aria-modal="true"
              aria-label="Command Palette"
              ref={contentRef}
            >
              <div className="flex w-full flex-col">{props.children}</div>
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}
