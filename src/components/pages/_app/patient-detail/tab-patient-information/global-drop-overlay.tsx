import { createPortal } from 'react-dom';
import { WarningCircleIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { UploadIllustration } from '@/components/dialogts/pages/_app/patient-detail/tab-patient-information/upload-attachements-dialog/upload-illustration';
import type { GlobalDropOverlayHook } from '@/hooks/pages/_app/patient-detail/global-drop-overlay';
import { cn } from '@/utils/common/cn';

interface GlobalDropOverlayProps {
  globalDropOverlay: GlobalDropOverlayHook;
}

export function GlobalDropOverlay(props: GlobalDropOverlayProps) {
  const { t } = useTranslation();
  const { isDragging, isStorageFull } = props.globalDropOverlay;

  return createPortal(
    <AnimatePresence>
      {isDragging && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-9999 flex flex-col items-center justify-center"
        >
          <div
            className={cn(
              'absolute inset-0',
              isStorageFull ? 'bg-destructive/5' : 'bg-primary/3'
            )}
          />
          {isStorageFull ? (
            <>
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 200, damping: 20 }}
                className="relative z-10"
              >
                <div className="relative flex items-center justify-center size-20 rounded-full bg-destructive/10">
                  <WarningCircleIcon
                    weight="duotone"
                    className="size-12 text-destructive"
                  />
                </div>
              </motion.div>
              <motion.div
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 5, opacity: 0 }}
                transition={{ delay: 0.08 }}
                className="relative z-10 mt-5 text-center"
              >
                <h3 className="text-lg font-semibold text-destructive">
                  {t('patientDetail.attachments.storageFullTitle')}
                </h3>
                <p className="mt-1.5 text-sm text-text-secondary">
                  {t('patientDetail.attachments.storageFullDescription')}
                </p>
              </motion.div>
            </>
          ) : (
            <>
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 200, damping: 20 }}
                className="relative z-10"
              >
                <UploadIllustration className="h-20 w-20" />
              </motion.div>
              <motion.div
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 5, opacity: 0 }}
                transition={{ delay: 0.08 }}
                className="relative z-10 mt-5 text-center"
              >
                <h3 className="text-lg font-semibold text-text-primary">
                  {t('patientDetail.attachments.dropToUpload')}
                </h3>
                <p className="mt-1.5 text-sm text-text-secondary">
                  {t('patientDetail.attachments.releaseToUpload')}
                </p>
              </motion.div>
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
