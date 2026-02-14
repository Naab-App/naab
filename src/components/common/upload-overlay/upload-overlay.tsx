import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import type { LoadingSpinnerProps } from '@/components/common/loading-spinner';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { cn } from '@/utils/common/cn';

const EXIT_OVERLAY_TRANSITION = {
  duration: 0.45,
  ease: [0.22, 1, 0.36, 1]
} as const;

const EXIT_SPINNER_TRANSITION = {
  duration: 0.3,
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
          aria-live="polite"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={EXIT_OVERLAY_TRANSITION}
          className={cn(
            'absolute inset-0 flex items-center justify-center bg-background-base/70 backdrop-blur-sm',
            props.className
          )}
        >
          <motion.div
            initial={{ scale: 1, opacity: 1, filter: 'blur(0px)' }}
            animate={{ scale: 1, opacity: 1, filter: 'blur(0px)' }}
            exit={{ scale: 0.6, opacity: 0, filter: 'blur(4px)' }}
            transition={EXIT_SPINNER_TRANSITION}
          >
            <LoadingSpinner size={spinnerSize} color="default" removePadding />
          </motion.div>
          <span className="sr-only">{t('fileUpload.uploading')}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
