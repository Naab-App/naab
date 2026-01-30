'use client';

import {
  type DragEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';

import { UploadSimpleIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';

import { cn } from '@/utils/common';

import type { FileError, FileUploadProps } from './types';
import { UploadIllustration } from './upload-illustration';

const FILE_SIZES = [
  'Bytes',
  'KB',
  'MB',
  'GB',
  'TB',
  'PB',
  'EB',
  'ZB',
  'YB'
] as const;

const formatBytes = (bytes: number, decimals = 2): string => {
  if (!+bytes) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const unit = FILE_SIZES[i] || FILE_SIZES[FILE_SIZES.length - 1];
  return `${Number.parseFloat((bytes / k ** i).toFixed(dm))} ${unit}`;
};

const DEFAULT_MAX_FILE_SIZE = 25 * 1024 * 1024;

export function FileUpload(props: FileUploadProps) {
  const {
    maxFileSize: maxFileSizeProp,
    uploadDelay: uploadDelayProp,
    acceptedFileTypes: acceptedFileTypesProp,
    currentFile,
    className,
    validateFile,
    onUploadError,
    onUploadSuccess,
    onFileRemove
  } = props;

  const { t } = useTranslation();
  const maxFileSize = maxFileSizeProp ?? DEFAULT_MAX_FILE_SIZE;
  const uploadDelay = uploadDelayProp ?? 2000;
  const acceptedFileTypes = useMemo(
    () => acceptedFileTypesProp ?? [],
    [acceptedFileTypesProp]
  );

  const [file, setFile] = useState<File | null>(currentFile ?? null);
  const [status, setStatus] = useState<'idle' | 'dragging' | 'uploading'>(
    'idle'
  );
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<FileError | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(
    () => () => {
      if (uploadIntervalRef.current) {
        clearInterval(uploadIntervalRef.current);
      }
    },
    []
  );

  const validateFileSize = useCallback(
    (f: File): FileError | null => {
      if (f.size > maxFileSize) {
        return {
          message: `File size exceeds ${formatBytes(maxFileSize)}`,
          code: 'FILE_TOO_LARGE'
        };
      }
      return null;
    },
    [maxFileSize]
  );

  const validateFileType = useCallback(
    (f: File): FileError | null => {
      if (!acceptedFileTypes?.length) return null;
      const fileType = f.type.toLowerCase();
      if (
        !acceptedFileTypes.some((type) => fileType.match(type.toLowerCase()))
      ) {
        return {
          message: `File type must be ${acceptedFileTypes.join(', ')}`,
          code: 'INVALID_FILE_TYPE'
        };
      }
      return null;
    },
    [acceptedFileTypes]
  );

  const handleError = useCallback(
    (err: FileError) => {
      setError(err);
      onUploadError?.(err);
      setTimeout(() => {
        setError(null);
        setStatus('idle');
      }, 3000);
    },
    [onUploadError]
  );

  const simulateUpload = useCallback(
    (uploadingFile: File) => {
      let currentProgress = 0;
      if (uploadIntervalRef.current) {
        clearInterval(uploadIntervalRef.current);
      }
      uploadIntervalRef.current = setInterval(
        () => {
          currentProgress += 5;
          if (currentProgress >= 100) {
            if (uploadIntervalRef.current) {
              clearInterval(uploadIntervalRef.current);
            }
            setProgress(0);
            setStatus('idle');
            setFile(null);
            onUploadSuccess?.(uploadingFile);
          } else {
            setStatus((prev) => {
              if (prev === 'uploading') {
                setProgress(currentProgress);
                return 'uploading';
              }
              if (uploadIntervalRef.current) {
                clearInterval(uploadIntervalRef.current);
              }
              return prev;
            });
          }
        },
        uploadDelay / (100 / 5)
      );
    },
    [onUploadSuccess, uploadDelay]
  );

  const handleFileSelect = useCallback(
    (selectedFile: File | null) => {
      if (!selectedFile) return;
      setError(null);
      const sizeError = validateFileSize(selectedFile);
      if (sizeError) {
        handleError(sizeError);
        return;
      }
      const typeError = validateFileType(selectedFile);
      if (typeError) {
        handleError(typeError);
        return;
      }
      const customError = validateFile?.(selectedFile);
      if (customError) {
        handleError(customError);
        return;
      }
      setFile(selectedFile);
      setStatus('uploading');
      setProgress(0);
      simulateUpload(selectedFile);
    },
    [simulateUpload, validateFileSize, validateFileType, validateFile, handleError]
  );

  const handleDragOver = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setStatus((prev) => (prev !== 'uploading' ? 'dragging' : prev));
  }, []);

  const handleDragLeave = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setStatus((prev) => (prev === 'dragging' ? 'idle' : prev));
  }, []);

  const handleDrop = useCallback(
    (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      if (status === 'uploading') return;
      setStatus('idle');
      const droppedFile = e.dataTransfer.files?.[0];
      if (droppedFile) handleFileSelect(droppedFile);
    },
    [status, handleFileSelect]
  );

  const handleFileInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const selectedFile = e.target.files?.[0];
      handleFileSelect(selectedFile || null);
      if (e.target) e.target.value = '';
    },
    [handleFileSelect]
  );

  const triggerFileInput = useCallback(() => {
    if (status === 'uploading') return;
    fileInputRef.current?.click();
  }, [status]);

  const resetState = useCallback(() => {
    setFile(null);
    setStatus('idle');
    setProgress(0);
    onFileRemove?.();
  }, [onFileRemove]);

  return (
    <div
      aria-label="File upload"
      className={cn('relative mx-auto w-full max-w-sm', className || '')}
      role="complementary"
    >
      <div
        className={cn(
          'relative w-full rounded-xl border-2 border-dashed transition-all duration-200',
          status === 'dragging'
            ? 'border-primary bg-primary/5'
            : 'border-border-default bg-background-surface/30',
          error ? 'border-destructive/50' : ''
        )}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div className="relative min-h-[200px]">
          <AnimatePresence mode="wait">
            {status === 'idle' || status === 'dragging' ? (
              <motion.div
                key="dropzone"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="absolute inset-0 flex flex-col items-center justify-center p-6"
              >
                <motion.div
                  animate={{
                    scale: status === 'dragging' ? 1.15 : 1
                  }}
                  transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                  className="relative"
                >
                  <motion.div
                    animate={{
                      opacity: status === 'dragging' ? 1 : 0,
                      scale: status === 'dragging' ? 1.5 : 1
                    }}
                    transition={{ duration: 0.3 }}
                    className="absolute inset-0 rounded-full bg-primary/10 blur-xl"
                  />
                  <UploadIllustration />
                </motion.div>
                <div className="mb-4 space-y-1.5 text-center">
                  <h3 className="font-semibold text-text-primary text-lg">
                    {t('fileUpload.dragAndDropOr')}
                  </h3>
                </div>
                <button
                  className="flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 font-medium text-primary-foreground text-sm transition-all duration-200 hover:bg-primary-hover"
                  onClick={triggerFileInput}
                  type="button"
                >
                  <span>{t('fileUpload.uploadFile')}</span>
                  <UploadSimpleIcon className="h-4 w-4" weight="bold" />
                </button>
                <p className="mt-3 text-text-tertiary text-xs">
                  {t('fileUpload.orDragAndDrop')}
                </p>
                <input
                  accept={acceptedFileTypes?.join(',')}
                  aria-label="File input"
                  className="sr-only"
                  onChange={handleFileInputChange}
                  ref={fileInputRef}
                  type="file"
                />
              </motion.div>
            ) : status === 'uploading' ? (
              <motion.div
                key="uploading"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="absolute inset-0 flex flex-col items-center justify-center p-6"
              >
                <div className="mb-4 relative">
                  <div className="size-16 rounded-full border-4 border-primary/20">
                    <svg className="size-full -rotate-90">
                      <circle
                        cx="32"
                        cy="32"
                        r="28"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="4"
                        className="text-primary"
                        strokeDasharray={`${(progress / 100) * 176} 176`}
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>
                  <span className="absolute inset-0 flex items-center justify-center text-sm font-semibold text-primary">
                    {Math.round(progress)}%
                  </span>
                </div>
                <div className="mb-4 space-y-1.5 text-center">
                  <h3 className="truncate font-semibold text-text-primary text-sm max-w-[200px]">
                    {file?.name}
                  </h3>
                  <p className="text-xs text-text-secondary">
                    {formatBytes(file?.size || 0)}
                  </p>
                </div>
                <button
                  className="flex items-center justify-center gap-2 rounded-lg bg-background-surface border border-border-default px-4 py-2.5 font-medium text-text-primary text-sm transition-all duration-200 hover:bg-background-elevated"
                  onClick={resetState}
                  type="button"
                >
                  {t('fileUpload.cancel')}
                </button>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-lg border border-destructive/20 bg-destructive/10 px-4 py-2"
            >
              <p className="text-destructive text-sm">{error.message}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

FileUpload.displayName = 'FileUpload';
