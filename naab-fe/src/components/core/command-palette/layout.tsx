import {
  type PropsWithChildren,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import { FloatingLayerProvider } from '@/components/ui/floating-layer';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useDialogToastLayerRegistration } from '@/hooks/common/dialog-toast-layer-registration';
import { useDialogsStore } from '@/stores/dialogs/store';
import { focusAutoFocusTarget } from '@/utils/common/can-auto-focus';

const OVERLAY_ANIMATION = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.15, ease: 'easeInOut' as const }
};

const CONTENT_ANIMATION = {
  initial: { opacity: 0, scale: 0.99 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.95 },
  transition: { duration: 0.15, ease: 'easeInOut' as const }
};

const COMMAND_PALETTE_DIALOG_ID = 'command-palette';

interface CommandPaletteLayoutProps extends PropsWithChildren {
  isDefaultRootView: boolean;
}

export function CommandPaletteLayout(props: CommandPaletteLayoutProps) {
  const { isMobile } = useBreakpoint();
  const { t } = useTranslation();
  const isOpen = useDialogsStore((state) => state.isOpen('commandPalette'));
  const closeFn = useDialogsStore((state) => state.close);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const allowBackdropCloseRef = useRef(true);
  const prevIsOpenForBackdropRef = useRef(false);
  const wasOpenRef = useRef(false);
  const baselineHeightRef = useRef<number | null>(null);
  const hasBaselineForSessionRef = useRef(false);
  const [lockedHeight, setLockedHeight] = useState<number | null>(null);
  const [floatingLayerContainer, setFloatingLayerContainer] =
    useState<HTMLDivElement | null>(null);

  const close = useCallback(() => closeFn('commandPalette'), [closeFn]);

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
      const baseline = baselineHeightRef.current;
      if (baseline) {
        setLockedHeight((current) =>
          current === baseline ? current : baseline
        );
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
      setLockedHeight((current) =>
        current === naturalHeight ? current : naturalHeight
      );
    }
  }, [isOpen, props.isDefaultRootView]);

  useDialogToastLayerRegistration(isOpen, COMMAND_PALETTE_DIALOG_ID, close);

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

  useLayoutEffect(() => {
    if (!isOpen) return;
    const input = contentRef.current?.querySelector<HTMLInputElement>('input');
    focusAutoFocusTarget(input, { preventScroll: true });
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
          accessibilityTitle={t('commandPalette.title')}
          accessibilityDescription={t('commandPalette.description')}
          className="gap-0 rounded-t-2xl border-border-default bg-background-base p-0 shadow-2xl"
          data-dms-command-palette-root="true"
          ref={contentRef}
        >
          <div className="flex w-full flex-col">{props.children}</div>
        </DrawerContent>
      </Drawer>
    );
  }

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
            className="fixed inset-0 bg-black/40 backdrop-blur-[2px] pointer-events-auto"
            onClick={() => {
              if (!allowBackdropCloseRef.current) {
                return;
              }
              close();
            }}
            initial={OVERLAY_ANIMATION.initial}
            animate={OVERLAY_ANIMATION.animate}
            exit={OVERLAY_ANIMATION.exit}
            transition={OVERLAY_ANIMATION.transition}
          />
          <div className="fixed inset-0 flex items-center justify-center pointer-events-none">
            <motion.div
              className="bg-background-base flex w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-border-default shadow-2xl pointer-events-auto"
              data-dms-command-palette-root="true"
              initial={CONTENT_ANIMATION.initial}
              animate={CONTENT_ANIMATION.animate}
              exit={CONTENT_ANIMATION.exit}
              transition={CONTENT_ANIMATION.transition}
              style={
                lockedHeight !== null
                  ? { height: lockedHeight, maxHeight: '600px' }
                  : { maxHeight: '600px' }
              }
              role="dialog"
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
