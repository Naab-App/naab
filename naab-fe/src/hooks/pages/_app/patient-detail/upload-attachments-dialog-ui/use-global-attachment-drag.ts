import { useCallback, useEffect, useRef, useState } from 'react';
import { getPatientAttachmentDropPayload } from '@/utils/common/patient-attachment-upload';

const DRAG_LEAVE_TIMEOUT_MS = 200;

interface UseGlobalAttachmentDragOptions {
  isOpen: boolean;
  canUpload: boolean;
  onFilesDrop: (
    files: File[],
    options: { hasDirectories: boolean }
  ) => void;
}

export function useGlobalAttachmentDrag(options: UseGlobalAttachmentDragOptions) {
  const [isGlobalDragging, setIsGlobalDragging] = useState(false);
  const dragTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const resetGlobalDrag = useCallback(() => {
    if (dragTimeoutRef.current) {
      clearTimeout(dragTimeoutRef.current);
      dragTimeoutRef.current = null;
    }
    setIsGlobalDragging(false);
  }, []);

  useEffect(() => {
    if (!options.isOpen) {
      resetGlobalDrag();

      return;
    }

    const onDragOver = (event: globalThis.DragEvent) => {
      event.preventDefault();
      if (!event.dataTransfer?.types?.includes('Files')) return;
      setIsGlobalDragging(true);
      if (dragTimeoutRef.current) clearTimeout(dragTimeoutRef.current);
      dragTimeoutRef.current = setTimeout(() => {
        setIsGlobalDragging(false);
      }, DRAG_LEAVE_TIMEOUT_MS);
    };

    const onDrop = (event: globalThis.DragEvent) => {
      event.preventDefault();
      resetGlobalDrag();
      if (!options.canUpload) return;
      const dropPayload = getPatientAttachmentDropPayload(event.dataTransfer);
      if (dropPayload.files.length > 0 || dropPayload.hasDirectories) {
        options.onFilesDrop(dropPayload.files, {
          hasDirectories: dropPayload.hasDirectories
        });
      }
    };

    const onDragEnd = () => {
      resetGlobalDrag();
    };

    window.addEventListener('dragover', onDragOver);
    window.addEventListener('drop', onDrop);
    window.addEventListener('dragend', onDragEnd);

    return () => {
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('drop', onDrop);
      window.removeEventListener('dragend', onDragEnd);
      if (dragTimeoutRef.current) clearTimeout(dragTimeoutRef.current);
    };
  }, [options.canUpload, options.isOpen, options.onFilesDrop, resetGlobalDrag]);

  return {
    isGlobalDragging,
    resetGlobalDrag
  };
}
