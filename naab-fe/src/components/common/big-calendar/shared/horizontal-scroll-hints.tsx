import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { SCROLL_HINT_FADE_PROPS } from '@/components/common/big-calendar/shared/scroll-hint-motion';

interface HorizontalScrollHintsProps {
  showLeft: boolean;
  showRight: boolean;
  leftOffset?: string;
  rightOffset?: string;
  topOffset?: string;
}

const HINT_SHELL_CLASS =
  'pointer-events-none absolute inset-y-0 z-30 flex items-center';

export function HorizontalScrollHints(props: HorizontalScrollHintsProps) {
  const top = props.topOffset ?? '0';

  return (
    <AnimatePresence>
      {props.showLeft && (
        <motion.div
          key="left"
          {...SCROLL_HINT_FADE_PROPS}
          className={HINT_SHELL_CLASS}
          style={{ top, left: props.leftOffset ?? '0.5rem' }}
        >
          <CaretLeftIcon
            className="size-4 text-text-secondary animate-scroll-hint-left"
            weight="bold"
          />
        </motion.div>
      )}
      {props.showRight && (
        <motion.div
          key="right"
          {...SCROLL_HINT_FADE_PROPS}
          className={HINT_SHELL_CLASS}
          style={{ top, right: props.rightOffset ?? '0.5rem' }}
        >
          <CaretRightIcon
            className="size-4 text-text-secondary animate-scroll-hint-right"
            weight="bold"
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
