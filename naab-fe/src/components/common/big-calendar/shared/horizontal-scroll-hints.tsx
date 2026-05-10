import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { SCROLL_HINT_FADE_PROPS } from '@/components/common/big-calendar/shared/scroll-hint-motion';
import { cn } from '@/utils/common/cn';

interface HorizontalScrollHintsProps {
  showLeft: boolean;
  showRight: boolean;
  leftOffset?: string;
  rightOffset?: string;
  topOffset?: string;
  className?: string;
}

export function HorizontalScrollHints(props: HorizontalScrollHintsProps) {
  return (
    <>
      <AnimatePresence>
        {props.showLeft && (
          <motion.div
            {...SCROLL_HINT_FADE_PROPS}
            className={cn(
              'pointer-events-none absolute z-30 flex items-center',
              props.className
            )}
            style={{
              left: props.leftOffset ?? '0.5rem',
              top: props.topOffset ?? '0',
              bottom: '0'
            }}
          >
            <CaretLeftIcon
              className="size-4 text-text-secondary animate-scroll-hint-left"
              weight="bold"
            />
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {props.showRight && (
          <motion.div
            {...SCROLL_HINT_FADE_PROPS}
            className={cn(
              'pointer-events-none absolute z-30 flex items-center',
              props.className
            )}
            style={{
              right: props.rightOffset ?? '0.5rem',
              top: props.topOffset ?? '0',
              bottom: '0'
            }}
          >
            <CaretRightIcon
              className="size-4 text-text-secondary animate-scroll-hint-right"
              weight="bold"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
