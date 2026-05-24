import { AnimatePresence, motion } from 'motion/react';
import type { LoadingSpinnerProps } from '@/components/common/loading-spinner';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { cn } from '@/utils/common/cn';

const TRANSITION = {
  duration: 0.24,
  ease: [0.22, 1, 0.36, 1]
} as const;

interface UploadOverlayProps {
  isVisible: boolean;
  spinnerSize?: LoadingSpinnerProps['size'];
  className?: string;
}

export function UploadOverlay(props: UploadOverlayProps) {
  return (
    <AnimatePresence>
      {props.isVisible && (
        <motion.div
          key="upload-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={TRANSITION}
          className={cn(
            'absolute inset-0 z-10 flex items-center justify-center bg-background-base/70 backdrop-blur-sm',
            props.className
          )}
        >
          <LoadingSpinner
            size={props.spinnerSize ?? 'xs'}
            color="default"
            removePadding
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
