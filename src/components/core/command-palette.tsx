import { useEffect } from 'react';

import { AnimatePresence, motion } from 'framer-motion';

import { useCommandPaletteStore } from '@/stores/command-palette';

const OVERLAY_ANIMATION = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.15, ease: 'easeInOut' }
};

const CONTENT_ANIMATION = {
  initial: { opacity: 0, scale: 0.99 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.95 },
  transition: { duration: 0.15, ease: 'easeInOut' }
};

export function CommandPalette() {
  const isOpen = useCommandPaletteStore((state) => state.isOpen);
  const toggle = useCommandPaletteStore((state) => state.toggle);
  const close = useCommandPaletteStore((state) => state.close);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === 'k') {
        event.preventDefault();
        toggle();
      }

      if (event.key === 'Escape' && isOpen) {
        event.preventDefault();
        close();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [toggle, close, isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50">
          <motion.div
            className="fixed inset-0 bg-black/50"
            onClick={close}
            initial={OVERLAY_ANIMATION.initial}
            animate={OVERLAY_ANIMATION.animate}
            exit={OVERLAY_ANIMATION.exit}
            transition={OVERLAY_ANIMATION.transition}
          />
          <div className="fixed inset-0 flex items-start justify-center pt-[20vh]">
            <motion.div
              className="bg-background w-full max-w-2xl rounded-lg border shadow-lg"
              initial={CONTENT_ANIMATION.initial}
              animate={CONTENT_ANIMATION.animate}
              exit={CONTENT_ANIMATION.exit}
              transition={CONTENT_ANIMATION.transition}
              role="dialog"
              aria-modal="true"
              aria-label="Command Palette"
            >
              <div className="min-h-[300px] flex items-center justify-center text-muted-foreground">
                Command Palette Content
              </div>
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}
