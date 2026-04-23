import type { ChevronMotionTransition } from '@/@types/pages/_app/side-bar/navigation-links/navigation-link/expand-chevron';
import { CaretRightIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '@/utils/common/cn';

interface ExpandChevronProps {
  isVisible: boolean;
  rotation: number;
  canCollapse: boolean;
  isExpanded: boolean;
  rotationTransition: ChevronMotionTransition;
  presenceTransition: ChevronMotionTransition;
  onToggle: () => void;
}

export function ExpandChevron(props: ExpandChevronProps) {
  return (
    <AnimatePresence initial={false}>
      {props.isVisible && (
        <motion.button
          type="button"
          initial={{ opacity: 0, rotate: props.rotation }}
          animate={{ opacity: 1, rotate: props.rotation }}
          exit={{ opacity: 0 }}
          transition={{
            opacity: props.presenceTransition,
            rotate: props.rotationTransition
          }}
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
