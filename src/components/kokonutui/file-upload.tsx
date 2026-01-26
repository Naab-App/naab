'use client';

import {
  type DragEvent,
  useCallback,
  useEffect,
  useRef,
  useState
} from 'react';

import {
  FileIcon,
  FilePdfIcon,
  ImageIcon,
  TrashIcon,
  UploadSimpleIcon,
  XIcon
} from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';

import { DialogWrapper } from '@/components/common/dialog-wrapper/dialog-wrapper';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/utils/common';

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

export const UploadIllustration = () => (
  <div className="relative h-20 w-20">
    <svg
      aria-label="Upload illustration"
      className="h-full w-full"
      fill="none"
      viewBox="0 0 100 100"
      xmlns="http://www.w3.org/2000/svg"
    >
      <title>Upload File Illustration</title>
      <circle
        className="stroke-border-default"
        cx="50"
        cy="50"
        r="45"
        strokeDasharray="4 4"
        strokeWidth="2"
      >
        <animateTransform
          attributeName="transform"
          dur="60s"
          from="0 50 50"
          repeatCount="indefinite"
          to="360 50 50"
          type="rotate"
        />
      </circle>

      <path
        className="fill-primary/10 stroke-primary"
        d="M30 35H70C75 35 75 40 75 40V65C75 70 70 70 70 70H30C25 70 25 65 25 65V40C25 35 30 35 30 35Z"
        strokeWidth="2"
      >
        <animate
          attributeName="d"
          dur="2s"
          repeatCount="indefinite"
          values="
            M30 35H70C75 35 75 40 75 40V65C75 70 70 70 70 70H30C25 70 25 65 25 65V40C25 35 30 35 30 35Z;
            M30 38H70C75 38 75 43 75 43V68C75 73 70 73 70 73H30C25 73 25 68 25 68V43C25 38 30 38 30 38Z;
            M30 35H70C75 35 75 40 75 40V65C75 70 70 70 70 70H30C25 70 25 65 25 65V40C25 35 30 35 30 35Z"
        />
      </path>

      <path
        className="stroke-primary"
        d="M30 35C30 35 35 35 40 35C45 35 45 30 50 30C55 30 55 35 60 35C65 35 70 35 70 35"
        fill="none"
        strokeWidth="2"
      />

      <g className="translate-y-2 transform">
        <line
          className="stroke-primary"
          strokeLinecap="round"
          strokeWidth="2"
          x1="50"
          x2="50"
          y1="45"
          y2="60"
        >
          <animate
            attributeName="y2"
            dur="2s"
            repeatCount="indefinite"
            values="60;55;60"
          />
        </line>
        <polyline
          className="stroke-primary"
          fill="none"
          points="42,52 50,45 58,52"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
        >
          <animate
            attributeName="points"
            dur="2s"
            repeatCount="indefinite"
            values="42,52 50,45 58,52;42,47 50,40 58,47;42,52 50,45 58,52"
          />
        </polyline>
      </g>
    </svg>
  </div>
);

interface FileError {
  message: string;
  code: string;
}

type FileItemStatus = 'uploading' | 'completed' | 'error';

interface FileItem {
  id: string;
  file: File;
  progress: number;
  status: FileItemStatus;
  error?: FileError;
  timeRemaining?: number;
}

interface FileUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onFilesAttach?: (files: File[]) => void;
  acceptedFileTypes?: string[];
  maxFileSize?: number;
  maxFiles?: number;
  validateFile?: (file: File) => FileError | null;
  /** Duration in milliseconds for the upload simulation per file. Defaults to 2000ms */
  uploadDelay?: number;
  title?: string;
  description?: string;
}

const DEFAULT_MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB
const DEFAULT_MAX_FILES = 10;
const UPLOAD_STEP_SIZE = 5;

function getFileIcon(file: File) {
  const type = file.type.toLowerCase();
  if (type.startsWith('image/')) {
    return <ImageIcon className="size-5" weight="duotone" />;
  }
  if (type === 'application/pdf') {
    return <FilePdfIcon className="size-5" weight="duotone" />;
  }
  return <FileIcon className="size-5" weight="duotone" />;
}

function getFileIconColor(file: File): string {
  const type = file.type.toLowerCase();
  if (type.startsWith('image/')) {
    return 'bg-green-500/10 text-green-600 ring-green-500/20';
  }
  if (type === 'application/pdf') {
    return 'bg-red-500/10 text-red-600 ring-red-500/20';
  }
  return 'bg-primary/10 text-primary ring-primary/20';
}

function FileItemRow({
  item,
  onRemove
}: {
  item: FileItem;
  onRemove: () => void;
}) {
  const { t } = useTranslation();
  const isUploading = item.status === 'uploading';
  const isCompleted = item.status === 'completed';
  const iconColor = getFileIconColor(item.file);

  const formatTimeRemaining = (seconds: number | undefined) => {
    if (!seconds) return '';
    if (seconds < 60) return `${seconds} ${t('fileUpload.secLeft')}`;
    return `${Math.ceil(seconds / 60)} ${t('fileUpload.minLeft')}`;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2 }}
      className="flex flex-col gap-2 px-4 py-3 border-b border-border-subtle last:border-b-0"
    >
      <div className="flex items-center gap-3">
        <div
          className={cn(
            'size-10 rounded-lg flex items-center justify-center ring-1 shrink-0',
            iconColor
          )}
        >
          {getFileIcon(item.file)}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-text-primary truncate">
            {item.file.name}
          </p>
          <div className="flex items-center gap-2 text-xs text-text-secondary">
            <span>{formatBytes(item.file.size)}</span>
            {isUploading && item.timeRemaining && (
              <>
                <span>•</span>
                <span>{formatTimeRemaining(item.timeRemaining)}</span>
              </>
            )}
            {isCompleted && (
              <>
                <span>•</span>
                <span className="text-success">
                  {t('fileUpload.completed')}
                </span>
              </>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isUploading && (
            <span className="text-sm font-medium text-primary tabular-nums">
              {Math.round(item.progress)}%
            </span>
          )}
          <Button
            variant="ghost"
            size="sm"
            className={cn(
              'size-8 p-0',
              isCompleted
                ? 'text-text-secondary hover:text-destructive hover:bg-destructive/10'
                : 'text-text-secondary hover:text-text-primary'
            )}
            onClick={onRemove}
          >
            {isCompleted ? (
              <TrashIcon className="size-4" weight="duotone" />
            ) : (
              <XIcon className="size-4" weight="bold" />
            )}
          </Button>
        </div>
      </div>
      {isUploading && (
        <div className="ms-[52px]">
          <Progress value={item.progress} className="h-1.5" />
        </div>
      )}
    </motion.div>
  );
}

export function FileUploadDialog({
  open,
  onOpenChange,
  onFilesAttach,
  acceptedFileTypes = [],
  maxFileSize = DEFAULT_MAX_FILE_SIZE,
  maxFiles = DEFAULT_MAX_FILES,
  validateFile,
  uploadDelay = 2000,
  title,
  description
}: FileUploadDialogProps) {
  const { t } = useTranslation();
  const [files, setFiles] = useState<FileItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadIntervalsRef = useRef<Map<string, NodeJS.Timeout>>(new Map());

  const dialogTitle = title ?? t('fileUpload.dialogTitle');
  const dialogDescription = description ?? t('fileUpload.dialogDescription');

  const uploadingCount = files.filter((f) => f.status === 'uploading').length;
  const completedFiles = files.filter((f) => f.status === 'completed');
  const hasFiles = files.length > 0;

  // Cleanup intervals on unmount
  useEffect(
    () => () => {
      uploadIntervalsRef.current.forEach((interval) => clearInterval(interval));
      uploadIntervalsRef.current.clear();
    },
    []
  );

  // Reset state when dialog closes
  useEffect(() => {
    if (!open) {
      // Clear all intervals
      uploadIntervalsRef.current.forEach((interval) => clearInterval(interval));
      uploadIntervalsRef.current.clear();
      // Reset files after animation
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
          // Start upload simulation after state update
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
        {/* Dropzone */}
        <div
          className={cn(
            'mx-6 mb-4 rounded-xl border-2 border-dashed transition-all duration-200',
            isDragging
              ? 'border-primary bg-primary/5'
              : 'border-border-default bg-background-surface/30',
            'hover:border-primary/50 hover:bg-primary/5'
          )}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <div className="flex flex-col items-center justify-center py-8 px-4">
            <div className="mb-4">
              <UploadIllustration />
            </div>
            <div className="text-center space-y-1">
              <p className="text-sm text-text-secondary">
                <button
                  type="button"
                  onClick={triggerFileInput}
                  className="text-primary font-medium hover:underline cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary/50 rounded"
                >
                  {t('fileUpload.clickToUpload')}
                </button>{' '}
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

        {/* Files List */}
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
                      ? `${uploadingCount} ${t('fileUpload.filesUploading')}...`
                      : `${files.length} ${t('fileUpload.filesReady')}`}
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

        {/* Footer */}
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

// Legacy single-file upload component for backwards compatibility
interface FileUploadProps {
  onUploadSuccess?: (file: File) => void;
  onUploadError?: (error: FileError) => void;
  acceptedFileTypes?: string[];
  maxFileSize?: number;
  currentFile?: File | null;
  onFileRemove?: () => void;
  uploadDelay?: number;
  validateFile?: (file: File) => FileError | null;
  className?: string;
}

export function FileUpload({
  onUploadSuccess = () => {},
  onUploadError = () => {},
  acceptedFileTypes = [],
  maxFileSize = DEFAULT_MAX_FILE_SIZE,
  currentFile: initialFile = null,
  onFileRemove = () => {},
  uploadDelay = 2000,
  validateFile = () => null,
  className
}: FileUploadProps) {
  const { t } = useTranslation();
  const [file, setFile] = useState<File | null>(initialFile);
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
    if (onFileRemove) onFileRemove();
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
                animate={{
                  opacity: status === 'dragging' ? 0.8 : 1,
                  scale: status === 'dragging' ? 0.98 : 1
                }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="absolute inset-0 flex flex-col items-center justify-center p-6"
              >
                <div className="mb-4">
                  <UploadIllustration />
                </div>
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
