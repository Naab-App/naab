import { CaretDownIcon, CaretUpIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '@/utils/common/cn';

interface VerticalScrollHintsProps {
  showAbove: boolean;
  showBelow: boolean;
  topOffset?: string;
  bottomOffset?: string;
  className?: string;
}

export function VerticalScrollHints(props: VerticalScrollHintsProps) {
  return (
    <>
      <AnimatePresence>
        {props.showAbove && (
          <motion.div
            aria-hidden
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className={cn(
              'pointer-events-none absolute inset-x-0 z-30 flex justify-center',
              props.className
            )}
            style={{ top: props.topOffset ?? '0.5rem' }}
          >
            <CaretUpIcon
              className="size-4 text-text-secondary animate-scroll-hint-up"
              weight="bold"
            />
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {props.showBelow && (
          <motion.div
            aria-hidden
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className={cn(
              'pointer-events-none absolute inset-x-0 z-30 flex justify-center',
              props.className
            )}
            style={{ bottom: props.bottomOffset ?? '0.5rem' }}
          >
            <CaretDownIcon
              className="size-4 text-text-secondary animate-scroll-hint-down"
              weight="bold"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
