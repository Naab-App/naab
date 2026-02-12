import { CaretDownIcon, CaretUpIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';

type SortDirection = 'asc' | 'desc' | false;

interface AnimatedSortIconProps {
  direction: SortDirection;
}

const SPRING = { type: 'spring', stiffness: 500, damping: 30 } as const;
const FADE = { duration: 0.2, ease: 'easeOut' } as const;

export function AnimatedSortIcon(props: AnimatedSortIconProps) {
  const { direction } = props;

  return (
    <div className="relative flex flex-col items-center justify-center size-4 overflow-hidden">
      <AnimatePresence mode="popLayout" initial={false}>
        {direction === false && (
          <>
            <motion.span
              key="up-neutral"
              className="text-text-tertiary/70"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={FADE}
            >
              <CaretUpIcon className="size-3" weight="bold" />
            </motion.span>
            <motion.span
              key="down-neutral"
              className="text-text-tertiary/70 -mt-0.5"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={FADE}
            >
              <CaretDownIcon className="size-3" weight="bold" />
            </motion.span>
          </>
        )}
        {direction === 'desc' && (
          <motion.span
            key="down-active"
            className="absolute text-text-primary"
            initial={{ y: 3, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={SPRING}
          >
            <CaretDownIcon className="size-4" weight="bold" />
          </motion.span>
        )}
        {direction === 'asc' && (
          <motion.span
            key="up-active"
            className="absolute text-text-primary"
            initial={{ rotateX: 180, opacity: 0 }}
            animate={{ rotateX: 0, opacity: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={SPRING}
          >
            <CaretUpIcon className="size-4" weight="bold" />
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}
