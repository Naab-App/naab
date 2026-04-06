import { useCallback, useMemo, useState } from 'react';
import { api } from '@/api';
import type { NotificationResponse } from '@/api/notifications/types';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

function triggerBrowserDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function getExportIdFromNotification(
  notification: NotificationResponse
): string | null {
  if (notification.type !== 'export_ready') {
    return null;
  }

  const metadata = notification.metadata as Record<string, unknown> | null;
  const exportId = metadata?.exportId;

  return typeof exportId === 'string' && exportId.length > 0 ? exportId : null;
}

export function useNotificationItem(notification: NotificationResponse) {
  const { t } = useTranslation();
  const markAsReadMutation = api.notifications.hooks.useMarkAsRead();
  const [isDownloading, setIsDownloading] = useState(false);

  const exportId = useMemo(
    () => getExportIdFromNotification(notification),
    [notification]
  );

  const hasDownloadAction = exportId !== null;
  const showMarkAsReadAction = !notification.isRead;

  const showContextMenu = hasDownloadAction || showMarkAsReadAction;

  const handleMarkAsReadFromMenu = useCallback(() => {
    if (!notification.isRead) {
      markAsReadMutation.mutate(notification.id);
    }
  }, [markAsReadMutation, notification.id, notification.isRead]);

  const handleDownloadExport = useCallback(async () => {
    if (!exportId) {
      return;
    }
    setIsDownloading(true);
    try {
      if (!notification.isRead) {
        await markAsReadMutation.mutateAsync(notification.id);
      }
      const file = await api.exports.functions.downloadExport(exportId);
      triggerBrowserDownload(file.blob, file.fileName);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : t('notifications.contextMenu.downloadFailed');
      toast.error(message);
    } finally {
      setIsDownloading(false);
    }
  }, [
    exportId,
    markAsReadMutation,
    notification.id,
    notification.isRead,
    t
  ]);

  return {
    showContextMenu,
    hasDownloadAction,
    showMarkAsReadAction,
    isDownloading,
    handleMarkAsReadFromMenu,
    handleDownloadExport
  };
}
