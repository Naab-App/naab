import { CaretRightIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '@/utils/common/cn';

interface ExpandChevronProps {
  isVisible: boolean;
  rotation: number;
  canCollapse: boolean;
  isExpanded: boolean;
  transition: {
    duration: number;
    ease?: readonly [number, number, number, number];
  };
  onToggle: () => void;
}

export function ExpandChevron(props: ExpandChevronProps) {
  return (
    <AnimatePresence initial={false}>
      {props.isVisible && (
        <motion.button
          type="button"
          initial={false}
          animate={{ rotate: props.rotation, opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={props.transition}
          className={cn(
            'shrink-0 p-0.5 -m-0.5 rounded cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
            !props.canCollapse && 'pointer-events-none'
          )}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            props.onToggle();
          }}
          onMouseDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          aria-label={props.isExpanded ? 'Collapse' : 'Expand'}
          aria-expanded={props.isExpanded}
        >
          <CaretRightIcon className="size-4" weight="bold" />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
