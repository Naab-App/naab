import { useCallback, useEffect, useRef, useState } from 'react';

import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';

import { UploadIllustration } from '@/components/kokonutui/file-upload';

interface GlobalDropOverlayProps {
  onFileDrop: (file: File) => void;
  isEnabled?: boolean;
}

export function GlobalDropOverlay(props: GlobalDropOverlayProps) {
  const { t } = useTranslation();
  const [isDragging, setIsDragging] = useState(false);
  const dragCounter = useRef(0);
  const isEnabled = props.isEnabled ?? true;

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
      if (dragCounter.current === 0) {
        setIsDragging(false);
      }
    },
    [isEnabled]
  );

  const handleDragOver = useCallback(
    (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
    },
    []
  );

  const handleDrop = useCallback(
    (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (!isEnabled) return;
      dragCounter.current = 0;
      setIsDragging(false);
      const files = e.dataTransfer?.files;
      if (files && files.length > 0) {
        props.onFileDrop(files[0]);
      }
    },
    [isEnabled, props.onFileDrop]
  );

  useEffect(() => {
    if (!isEnabled) {
      setIsDragging(false);
      dragCounter.current = 0;
      return;
    }

    window.addEventListener('dragenter', handleDragEnter);
    window.addEventListener('dragleave', handleDragLeave);
    window.addEventListener('dragover', handleDragOver);
    window.addEventListener('drop', handleDrop);

    return () => {
      window.removeEventListener('dragenter', handleDragEnter);
      window.removeEventListener('dragleave', handleDragLeave);
      window.removeEventListener('dragover', handleDragOver);
      window.removeEventListener('drop', handleDrop);
    };
  }, [isEnabled, handleDragEnter, handleDragLeave, handleDragOver, handleDrop]);

  return (
    <AnimatePresence>
      {isDragging && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center"
        >
          <div className="absolute inset-0 bg-background-base/80 backdrop-blur-md" />
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute inset-0 border-4 border-dashed border-primary rounded-lg m-2" />
          </div>
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ duration: 0.2, delay: 0.05 }}
            className="relative z-10 flex flex-col items-center gap-6 p-8 rounded-xl bg-background-surface/90 border border-border-default shadow-lg"
          >
            <div className="scale-150">
              <UploadIllustration />
            </div>
            <div className="text-center space-y-2">
              <h3 className="text-xl font-semibold text-text-primary">
                {t('patientDetail.attachments.dropToUpload')}
              </h3>
              <p className="text-sm text-text-secondary">
                {t('patientDetail.attachments.releaseToUpload')}
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
