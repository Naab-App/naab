import { useState } from 'react';

export interface TreatmentAttachment {
  id: string;
  filename: string;
  url: string;
  thumbnailUrl: string;
  notes?: string;
}

const MOCK_ATTACHMENTS: TreatmentAttachment[] = [
  {
    id: 'att-1',
    filename: 'أشعة_الفك_العلوي.jpg',
    url: '/attachments/xray_upper_jaw.jpg',
    thumbnailUrl: 'https://picsum.photos/seed/dental1/200/200'
  },
  {
    id: 'att-2',
    filename: 'فحص_الأسنان.jpg',
    url: '/attachments/tooth_examination.jpg',
    thumbnailUrl: 'https://picsum.photos/seed/dental2/200/200'
  },
  {
    id: 'att-3',
    filename: 'صورة_التسوس.jpg',
    url: '/attachments/cavity_photo.jpg',
    thumbnailUrl: 'https://picsum.photos/seed/dental3/200/200'
  }
];

export type TreatmentAttachmentsDialogHook = ReturnType<typeof useTreatmentAttachmentsDialog>;

export function useTreatmentAttachmentsDialog() {
  const [attachments, setAttachments] = useState<TreatmentAttachment[]>(MOCK_ATTACHMENTS);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const toggleSelection = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const clearSelection = () => {
    setSelectedIds(new Set());
  };

  const deleteSelected = () => {
    setAttachments((prev) => prev.filter((att) => !selectedIds.has(att.id)));
    clearSelection();
  };

  const handleAddNotes = (_attachmentId: string) => {
    // TODO: Implement add notes dialog
  };

  const handleCopy = (attachment: TreatmentAttachment) => {
    navigator.clipboard.writeText(attachment.url);
  };

  const handleDownload = (attachment: TreatmentAttachment) => {
    window.open(attachment.url, '_blank');
  };

  return {
    attachments,
    selectedIds,
    toggleSelection,
    clearSelection,
    deleteSelected,
    handleAddNotes,
    handleCopy,
    handleDownload,
    hasSelection: selectedIds.size > 0
  };
}
