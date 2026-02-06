import { useCallback, useEffect, useRef, useState } from 'react';

import { WarningCircleIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';

import { cn } from '@/utils/common';
import { UploadIllustration } from './upload-attachements-dialog/upload-illustration';

interface GlobalDropOverlayProps {
  onFilesDrop: (files: File[]) => void;
  isEnabled?: boolean;
  isStorageFull?: boolean;
}

export function GlobalDropOverlay(props: GlobalDropOverlayProps) {
  const { t } = useTranslation();
  const [isDragging, setIsDragging] = useState(false);
  const dragCounter = useRef(0);
  const { onFilesDrop } = props;
  const isEnabled = props.isEnabled ?? true;
  const isStorageFull = props.isStorageFull ?? false;

  const resetDragState = useCallback(() => {
    dragCounter.current = 0;
    setIsDragging(false);
  }, []);

  const handleDragEnter = useCallback(
    (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (!isEnabled) return;
      if (e.dataTransfer?.types?.includes('Files')) {
        dragCounter.current += 1;
        if (dragCounter.current === 1) {
          setIsDragging(true);
        }
      }
    },
    [isEnabled]
  );

  const handleDragLeave = useCallback(
    (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (!isEnabled) return;
      dragCounter.current -= 1;
      if (dragCounter.current <= 0) {
        resetDragState();
      }
    },
    [isEnabled, resetDragState]
  );

  const handleDragOver = useCallback((e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDragEnd = useCallback(
    (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      if (!isEnabled) return;
      resetDragState();
    },
    [isEnabled, resetDragState]
  );

  const handleDrop = useCallback(
    (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      resetDragState();
      if (!isEnabled || isStorageFull) return;
      const files = Array.from(e.dataTransfer?.files ?? []);
      if (files.length > 0) {
        onFilesDrop(files);
      }
    },
    [isEnabled, isStorageFull, onFilesDrop, resetDragState]
  );

  useEffect(() => {
    if (!isEnabled) {
      resetDragState();
      return;
    }

    window.addEventListener('dragenter', handleDragEnter);
    window.addEventListener('dragleave', handleDragLeave);
    window.addEventListener('dragover', handleDragOver);
    window.addEventListener('dragend', handleDragEnd);
    window.addEventListener('dragexit', handleDragEnd);
    window.addEventListener('drop', handleDrop);

    return () => {
      window.removeEventListener('dragenter', handleDragEnter);
      window.removeEventListener('dragleave', handleDragLeave);
      window.removeEventListener('dragover', handleDragOver);
      window.removeEventListener('dragend', handleDragEnd);
      window.removeEventListener('dragexit', handleDragEnd);
      window.removeEventListener('drop', handleDrop);
    };
  }, [
    isEnabled,
    resetDragState,
    handleDragEnter,
    handleDragLeave,
    handleDragOver,
    handleDragEnd,
    handleDrop
  ]);

  return (
    <AnimatePresence>
      {isDragging && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="absolute inset-0 z-10 flex flex-col items-center justify-center"
        >
          <div
            className={cn(
              'absolute inset-0',
              isStorageFull
                ? 'bg-destructive/5 backdrop-blur-[2px]'
                : 'bg-primary/3 backdrop-blur-[2px]'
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
    </AnimatePresence>
  );
}
