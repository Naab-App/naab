import { type PropsWithChildren, useEffect, useRef } from 'react';

import { AnimatePresence, motion } from 'framer-motion';

import { useBreakpoint } from '@/hooks/common';
import { useCommandPaletteStore } from '@/stores/command-palette';
import { useOpenDialogsStore } from '@/stores/open-dialogs';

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

const CONTENT_ANIMATION_MOBILE = {
  initial: { opacity: 0, y: '100%' },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: '100%' },
  transition: { duration: 0.2, ease: 'easeOut' as const }
};

const COMMAND_PALETTE_DIALOG_ID = 'command-palette';

export function CommandPaletteLayout(props: PropsWithChildren) {
  const { isMobile } = useBreakpoint();
  const isOpen = useCommandPaletteStore((state) => state.isOpen);
  const toggle = useCommandPaletteStore((state) => state.toggle);
  const open = useCommandPaletteStore((state) => state.open);
  const close = useCommandPaletteStore((state) => state.close);
  const contentRef = useRef<HTMLDivElement | null>(null);

  // Register command palette with open dialogs store
  useEffect(() => {
    const { register, unregister } = useOpenDialogsStore.getState();
    if (isOpen) {
      register(COMMAND_PALETTE_DIALOG_ID, close);
    } else {
      unregister(COMMAND_PALETTE_DIALOG_ID);
    }
    return () => {
      unregister(COMMAND_PALETTE_DIALOG_ID);
    };
  }, [isOpen, close]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const isKShortcut =
        (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k';
      if (isKShortcut) {
        event.preventDefault();
        event.stopPropagation();
        
        // If command palette is already open, close it
        if (isOpen) {
          close();
          return;
        }
        
        // Close any other open dialogs first, then open command palette
        const openDialogsStore = useOpenDialogsStore.getState();
        if (openDialogsStore.hasOpenDialogs()) {
          openDialogsStore.closeAll();
        }
        
        open();
        return;
      }

      if (event.key === 'Escape' && isOpen) {
        event.preventDefault();
        event.stopPropagation();
        close();
      }
    };

    document.addEventListener('keydown', handleKeyDown, { capture: true });

    return () => {
      document.removeEventListener('keydown', handleKeyDown, { capture: true });
    };
  }, [toggle, open, close, isOpen]);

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

  // Mobile bottom sheet layout
  if (isMobile) {
    return (
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50">
            <motion.div
              className="fixed inset-0 bg-black/40 backdrop-blur-[2px]"
              onClick={close}
              initial={OVERLAY_ANIMATION.initial}
              animate={OVERLAY_ANIMATION.animate}
              exit={OVERLAY_ANIMATION.exit}
              transition={OVERLAY_ANIMATION.transition}
            />
            <motion.div
              className="fixed inset-x-0 bottom-0 bg-background-base max-h-[85dvh] overflow-hidden rounded-t-2xl border-t border-border-default shadow-2xl"
              initial={CONTENT_ANIMATION_MOBILE.initial}
              animate={CONTENT_ANIMATION_MOBILE.animate}
              exit={CONTENT_ANIMATION_MOBILE.exit}
              transition={CONTENT_ANIMATION_MOBILE.transition}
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

  // Desktop centered layout
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50">
          <motion.div
            className="fixed inset-0 bg-black/40 backdrop-blur-[2px]"
            onClick={close}
            initial={OVERLAY_ANIMATION.initial}
            animate={OVERLAY_ANIMATION.animate}
            exit={OVERLAY_ANIMATION.exit}
            transition={OVERLAY_ANIMATION.transition}
          />
          <div className="fixed inset-0 flex items-start justify-center pt-[20vh]">
            <motion.div
              className="bg-background-base w-full max-w-2xl overflow-hidden rounded-3xl border border-border-default shadow-2xl"
              initial={CONTENT_ANIMATION.initial}
              animate={CONTENT_ANIMATION.animate}
              exit={CONTENT_ANIMATION.exit}
              transition={CONTENT_ANIMATION.transition}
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
