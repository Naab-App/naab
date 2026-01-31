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

import { DialogWrapper } from '@/components/common/dialog-wrapper/dialog-wrapper';
import { Button } from '@/components/ui/button';
import { cn } from '@/utils/common';

import { FileItemRow } from './file-item-row';
import type { FileError, FileItem, FileUploadDialogProps } from './types';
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
const DEFAULT_MAX_FILES = 10;
const UPLOAD_STEP_SIZE = 5;

export function FileUploadDialog(props: FileUploadDialogProps) {
  const {
    open,
    onOpenChange,
    onFilesAttach,
    validateFile,
    maxFileSize: maxFileSizeProp,
    maxFiles: maxFilesProp,
    uploadDelay: uploadDelayProp,
    acceptedFileTypes: acceptedFileTypesProp,
    title,
    description
  } = props;

  const { t } = useTranslation();
  const [files, setFiles] = useState<FileItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadIntervalsRef = useRef<Map<string, NodeJS.Timeout>>(new Map());

  const maxFileSize = maxFileSizeProp ?? DEFAULT_MAX_FILE_SIZE;
  const maxFiles = maxFilesProp ?? DEFAULT_MAX_FILES;
  const uploadDelay = uploadDelayProp ?? 2000;
  const acceptedFileTypes = useMemo(
    () => acceptedFileTypesProp ?? [],
    [acceptedFileTypesProp]
  );

  const dialogTitle = title ?? t('fileUpload.dialogTitle');
  const dialogDescription = description ?? t('fileUpload.dialogDescription');

  const uploadingCount = files.filter((f) => f.status === 'uploading').length;
  const completedFiles = files.filter((f) => f.status === 'completed');
  const hasFiles = files.length > 0;

  useEffect(
    () => () => {
      uploadIntervalsRef.current.forEach((interval) => clearInterval(interval));
      uploadIntervalsRef.current.clear();
    },
    []
  );

  useEffect(() => {
    if (!open) {
      uploadIntervalsRef.current.forEach((interval) => clearInterval(interval));
      uploadIntervalsRef.current.clear();
      const timer = setTimeout(() => setFiles([]), 200);
      return () => clearTimeout(timer);
    }
  }, [open]);

  const validateFileInternal = useCallback(
    (file: File): FileError | null => {
      if (file.size > maxFileSize) {
        return {
          message: `${t('fileUpload.fileTooLarge')}: ${formatBytes(maxFileSize)}`,
          code: 'FILE_TOO_LARGE'
        };
      }
      if (acceptedFileTypes.length > 0) {
        const fileType = file.type.toLowerCase();
        if (
          !acceptedFileTypes.some((type) => fileType.match(type.toLowerCase()))
        ) {
          return {
            message: t('fileUpload.invalidFileType'),
            code: 'INVALID_FILE_TYPE'
          };
        }
      }
      return validateFile?.(file) ?? null;
    },
    [maxFileSize, acceptedFileTypes, validateFile, t]
  );

  const simulateUpload = useCallback(
    (fileItem: FileItem) => {
      const startTime = Date.now();
      const totalDuration = uploadDelay;
      let currentProgress = 0;

      const interval = setInterval(() => {
        currentProgress += UPLOAD_STEP_SIZE;
        const elapsed = Date.now() - startTime;
        const remaining = Math.max(
          0,
          Math.ceil((totalDuration - elapsed) / 1000)
        );

        if (currentProgress >= 100) {
          clearInterval(interval);
          uploadIntervalsRef.current.delete(fileItem.id);
          setFiles((prev) =>
            prev.map((f) =>
              f.id === fileItem.id
                ? { ...f, progress: 100, status: 'completed', timeRemaining: 0 }
                : f
            )
          );
        } else {
          setFiles((prev) =>
            prev.map((f) =>
              f.id === fileItem.id
                ? { ...f, progress: currentProgress, timeRemaining: remaining }
                : f
            )
          );
        }
      }, uploadDelay / (100 / UPLOAD_STEP_SIZE));

      uploadIntervalsRef.current.set(fileItem.id, interval);
    },
    [uploadDelay]
  );

  const handleFilesSelect = useCallback(
    (selectedFiles: FileList | File[]) => {
      const newFiles: FileItem[] = [];

      for (const file of selectedFiles) {
        if (files.length + newFiles.length >= maxFiles) break;

        const error = validateFileInternal(file);
        const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;

        const fileItem: FileItem = {
          id,
          file,
          progress: 0,
          status: error ? 'error' : 'uploading',
          error: error ?? undefined,
          timeRemaining: Math.ceil(uploadDelay / 1000)
        };

        newFiles.push(fileItem);

        if (!error) {
          setTimeout(() => simulateUpload(fileItem), 0);
        }
      }

      setFiles((prev) => [...prev, ...newFiles]);
    },
    [files.length, maxFiles, validateFileInternal, simulateUpload, uploadDelay]
  );

  const handleRemoveFile = useCallback((id: string) => {
    const interval = uploadIntervalsRef.current.get(id);
    if (interval) {
      clearInterval(interval);
      uploadIntervalsRef.current.delete(id);
    }
    setFiles((prev) => prev.filter((f) => f.id !== id));
  }, []);

  const handleDragOver = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      const droppedFiles = e.dataTransfer.files;
      if (droppedFiles.length > 0) {
        handleFilesSelect(droppedFiles);
      }
    },
    [handleFilesSelect]
  );

  const handleFileInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const selectedFiles = e.target.files;
      if (selectedFiles && selectedFiles.length > 0) {
        handleFilesSelect(selectedFiles);
      }
      if (e.target) e.target.value = '';
    },
    [handleFilesSelect]
  );

  const triggerFileInput = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleAttach = useCallback(() => {
    if (completedFiles.length > 0 && onFilesAttach) {
      onFilesAttach(completedFiles.map((f) => f.file));
    }
    onOpenChange(false);
  }, [completedFiles, onFilesAttach, onOpenChange]);

  const handleCancel = useCallback(() => {
    onOpenChange(false);
  }, [onOpenChange]);

  return (
    <DialogWrapper
      open={open}
      onOpenChange={onOpenChange}
      title={dialogTitle}
      description={dialogDescription}
      icon={UploadSimpleIcon}
      maxWidth="md:max-w-[520px]"
      hideFooter
    >
      <div className="flex flex-col">
        <div
          role="button"
          tabIndex={0}
          className={cn(
            'mx-6 mb-4 rounded-xl border-2 border-dashed transition-all duration-200 cursor-pointer',
            isDragging
              ? 'border-primary bg-primary/5'
              : 'border-border-default bg-background-surface/30',
            'hover:border-primary/50 hover:bg-primary/5',
            'focus:outline-none focus:ring-2 focus:ring-primary/50 focus:ring-offset-2'
          )}
          onClick={triggerFileInput}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              triggerFileInput();
            }
          }}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <div className="flex flex-col items-center justify-center py-8 px-4">
            <div>
              <UploadIllustration />
            </div>
            <div className="text-center space-y-1">
              <p className="text-sm text-text-secondary">
                <span className="text-primary font-medium">
                  {t('fileUpload.clickToUpload')}
                </span>{' '}
                {t('fileUpload.orDragDrop')}
              </p>
              <p className="text-xs text-text-tertiary">
                ({t('fileUpload.maxFileSize')}: {formatBytes(maxFileSize)})
              </p>
            </div>
          </div>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={acceptedFileTypes.join(',')}
          onChange={handleFileInputChange}
          className="sr-only"
          aria-label={t('fileUpload.selectFiles')}
        />
        <AnimatePresence>
          {hasFiles && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
            >
              <div className="border-t border-border-subtle">
                <div className="px-6 py-3">
                  <p className="text-sm font-medium text-text-primary">
                    {uploadingCount > 0
                      ? `${t('fileUpload.filesUploading', { count: uploadingCount })}...`
                      : t('fileUpload.filesReady', { count: files.length })}
                  </p>
                </div>
                <div className="max-h-[240px] overflow-y-auto">
                  <AnimatePresence mode="popLayout">
                    {files.map((item) => (
                      <FileItemRow
                        key={item.id}
                        item={item}
                        onRemove={() => handleRemoveFile(item.id)}
                      />
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border-subtle bg-background-surface/50">
          <Button variant="outline" onClick={handleCancel}>
            {t('common.cancel')}
          </Button>
          <Button
            variant="primary"
            onClick={handleAttach}
            disabled={completedFiles.length === 0 || uploadingCount > 0}
          >
            {t('fileUpload.attachFiles')}
          </Button>
        </div>
      </div>
    </DialogWrapper>
  );
}

FileUploadDialog.displayName = 'FileUploadDialog';
