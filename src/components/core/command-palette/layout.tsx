import {
  type PropsWithChildren,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from 'react';
import { useHotkey } from '@tanstack/react-hotkeys';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import { FloatingLayerProvider } from '@/components/ui/floating-layer';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { useDialogToastLayerRegistration } from '@/hooks/common/use-dialog-toast-layer-registration';
import { useDialogsStore } from '@/stores/dialogs/store';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { canAutoFocus } from '@/utils/common/can-auto-focus';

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

interface CommandPaletteLayoutProps extends PropsWithChildren {
  isDefaultRootView: boolean;
}

export function CommandPaletteLayout(props: CommandPaletteLayoutProps) {
  const { isMobile } = useBreakpoint();
  const isOpen = useDialogsStore((state) => state.isOpen('commandPalette'));
  const closeFn = useDialogsStore((state) => state.close);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const allowBackdropCloseRef = useRef(true);
  const prevIsOpenForBackdropRef = useRef(false);
  const wasOpenRef = useRef(false);
  const baselineHeightRef = useRef<number | null>(null);
  const hasBaselineForSessionRef = useRef(false);
  const paletteReducedMotion = usePaletteReducedMotion();
  const [lockedHeight, setLockedHeight] = useState<number | null>(null);
  const [floatingLayerContainer, setFloatingLayerContainer] =
    useState<HTMLDivElement | null>(null);

  const close = useCallback(() => closeFn('commandPalette'), [closeFn]);

  useHotkey(
    'Mod+K',
    (event: KeyboardEvent) => {
      if (event.isComposing) {
        return;
      }

      const dialogsStore = useDialogsStore.getState();
      if (dialogsStore.isOpen('commandPalette')) {
        dialogsStore.close('commandPalette');

        return;
      }

      if (dialogsStore.hasOpenDialogs()) {
        dialogsStore.closeAll();
      }

      dialogsStore.open('commandPalette');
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
      ignoreInputs: false,
      conflictBehavior: 'allow'
    }
  );

  useLayoutEffect(() => {
    const wasOpen = wasOpenRef.current;
    wasOpenRef.current = isOpen;

    if (isOpen && !wasOpen) {
      hasBaselineForSessionRef.current = false;
      setLockedHeight(baselineHeightRef.current);
    }
  }, [isOpen]);

  useLayoutEffect(() => {
    if (!isOpen || !props.isDefaultRootView || !contentRef.current) {
      return;
    }

    if (hasBaselineForSessionRef.current) {
      if (
        baselineHeightRef.current &&
        lockedHeight !== baselineHeightRef.current
      ) {
        setLockedHeight(baselineHeightRef.current);
      }

      return;
    }

    const el = contentRef.current;
    const savedHeight = el.style.height;
    el.style.height = 'auto';
    const naturalHeight = el.offsetHeight;
    el.style.height = savedHeight;

    if (naturalHeight > 0) {
      hasBaselineForSessionRef.current = true;
      baselineHeightRef.current = naturalHeight;
      setLockedHeight(naturalHeight);
    }
  }, [isOpen, props.isDefaultRootView, lockedHeight]);

  useDialogToastLayerRegistration(isOpen, COMMAND_PALETTE_DIALOG_ID, close);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) {
        return;
      }

      const dialogsStore = useDialogsStore.getState();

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
    if (!isOpen) {
      return;
    }
    let detached = false;
    let handlePointerDown: ((event: PointerEvent) => void) | undefined;

    queueMicrotask(() => {
      if (detached) {
        return;
      }

      handlePointerDown = (event: PointerEvent) => {
        if (!contentRef.current) {
          return;
        }
        if (
          floatingLayerContainer?.contains(event.target as Node) ||
          (event.target instanceof Element &&
            event.target.closest('[data-dms-floating-overlay]'))
        ) {
          return;
        }
        if (!contentRef.current.contains(event.target as Node)) {
          close();
        }
      };

      document.addEventListener('pointerdown', handlePointerDown);
    });

    return () => {
      detached = true;
      if (handlePointerDown) {
        document.removeEventListener('pointerdown', handlePointerDown);
      }
    };
  }, [isOpen, close, floatingLayerContainer]);

  useEffect(() => {
    if (!isOpen || !canAutoFocus()) return;
    const id = setTimeout(() => {
      const input =
        contentRef.current?.querySelector<HTMLInputElement>('input');
      input?.focus();
    }, 0);

    return () => clearTimeout(id);
  }, [isOpen]);

  if (!isOpen) {
    allowBackdropCloseRef.current = true;
  } else if (isOpen && !prevIsOpenForBackdropRef.current) {
    allowBackdropCloseRef.current = false;
    queueMicrotask(() => {
      allowBackdropCloseRef.current = true;
    });
  }
  prevIsOpenForBackdropRef.current = isOpen;

  const overlay = paletteReducedMotion
    ? REDUCED_OVERLAY_ANIMATION
    : OVERLAY_ANIMATION;

  const overlayClassName = paletteReducedMotion
    ? 'fixed inset-0 bg-black/40 pointer-events-auto'
    : 'fixed inset-0 bg-black/40 backdrop-blur-[2px] pointer-events-auto';

  if (isMobile) {
    return (
      <Drawer
        open={isOpen}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            close();
          }
        }}
      >
        <DrawerContent
          side="bottom"
          fitContent
          showCloseButton={false}
          className="gap-0 rounded-t-2xl border-border-default bg-background-base p-0 shadow-2xl"
          data-dms-command-palette-root="true"
          aria-label="Command Palette"
          ref={contentRef}
        >
          <div className="flex w-full flex-col">{props.children}</div>
        </DrawerContent>
      </Drawer>
    );
  }

  const desktopContent = paletteReducedMotion
    ? REDUCED_CONTENT_ANIMATION
    : CONTENT_ANIMATION;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 pointer-events-none">
          <div
            ref={setFloatingLayerContainer}
            data-slot="command-palette-floating-layer"
            className="fixed inset-0 z-60 pointer-events-none"
          />
          <motion.div
            className={overlayClassName}
            onClick={() => {
              if (!allowBackdropCloseRef.current) {
                return;
              }
              close();
            }}
            initial={overlay.initial}
            animate={overlay.animate}
            exit={overlay.exit}
            transition={overlay.transition}
          />
          <div className="fixed inset-0 flex items-center justify-center pointer-events-none">
            <motion.div
              className="bg-background-base flex w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-border-default shadow-2xl pointer-events-auto"
              data-dms-command-palette-root="true"
              initial={desktopContent.initial}
              animate={desktopContent.animate}
              exit={desktopContent.exit}
              transition={desktopContent.transition}
              style={
                lockedHeight !== null
                  ? { height: lockedHeight, maxHeight: '600px' }
                  : { maxHeight: '600px' }
              }
              role="dialog"
              aria-modal="true"
              aria-label="Command Palette"
              ref={contentRef}
            >
              <div className="flex min-h-0 w-full flex-1 flex-col">
                <FloatingLayerProvider container={floatingLayerContainer}>
                  {props.children}
                </FloatingLayerProvider>
              </div>
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}
