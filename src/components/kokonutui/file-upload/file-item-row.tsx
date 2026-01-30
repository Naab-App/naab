import {
  FileIcon,
  FilePdfIcon,
  ImageIcon,
  TrashIcon,
  XIcon
} from '@phosphor-icons/react';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/utils/common';

import type { FileItem } from './types';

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

interface FileItemRowProps {
  item: FileItem;
  onRemove: () => void;
}

export function FileItemRow(props: FileItemRowProps) {
  const { t } = useTranslation();
  const isUploading = props.item.status === 'uploading';
  const isCompleted = props.item.status === 'completed';
  const iconColor = getFileIconColor(props.item.file);

  const formatTimeRemaining = (seconds: number | undefined) => {
    if (!seconds) return '';
    if (seconds < 60) return t('fileUpload.secLeft', { count: seconds });
    return t('fileUpload.minLeft', { count: Math.ceil(seconds / 60) });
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
          {getFileIcon(props.item.file)}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-text-primary truncate">
            {props.item.file.name}
          </p>
          <div className="flex items-center gap-2 text-xs text-text-secondary">
            <span>{formatBytes(props.item.file.size)}</span>
            {isUploading && props.item.timeRemaining && (
              <>
                <span>•</span>
                <span>{formatTimeRemaining(props.item.timeRemaining)}</span>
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
              {Math.round(props.item.progress)}%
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
            onClick={props.onRemove}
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
          <Progress value={props.item.progress} className="h-1.5" />
        </div>
      )}
    </motion.div>
  );
}
