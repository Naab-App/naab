import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import type { LoadingSpinnerProps } from '@/components/common/loading-spinner';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { cn } from '@/utils/common/cn';

const OVERLAY_TRANSITION = {
  duration: 0.24,
  ease: [0.22, 1, 0.36, 1]
} as const;

const SPINNER_TRANSITION = {
  duration: 0.24,
  ease: [0.22, 1, 0.36, 1]
} as const;

interface UploadOverlayProps {
  isVisible: boolean;
  spinnerSize?: LoadingSpinnerProps['size'];
  className?: string;
}

export function UploadOverlay(props: UploadOverlayProps) {
  const { t } = useTranslation();
  const spinnerSize = props.spinnerSize ?? 'xs';

  return (
    <AnimatePresence>
      {props.isVisible && (
        <motion.div
          key="upload-overlay"
          role="status"
          aria-busy="true"
          aria-live="polite"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={OVERLAY_TRANSITION}
          className={cn(
            'absolute inset-0 z-10 flex items-center justify-center bg-background-base/70 backdrop-blur-sm',
            props.className
          )}
        >
          <motion.div
            initial={{ scale: 0.88, opacity: 0, filter: 'blur(6px)' }}
            animate={{ scale: 1, opacity: 1, filter: 'blur(0px)' }}
            exit={{ scale: 0.6, opacity: 0, filter: 'blur(4px)' }}
            transition={SPINNER_TRANSITION}
          >
            <LoadingSpinner size={spinnerSize} color="default" removePadding />
          </motion.div>
          <span className="sr-only">{t('fileUpload.uploading')}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
