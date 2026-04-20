import { useCallback, useEffect, useRef, useState } from 'react';
import {
  type PatientAttachmentDragClass,
  classifyPatientAttachmentDrag,
  classifyPatientAttachmentDragAsync
} from '@/utils/common/patient-attachment-upload';

export interface MousePosition {
  x: number;
  y: number;
}

interface UseGlobalDropOverlayOptions {
  onDrop: (dataTransfer: DataTransfer | null | undefined) => void;
  isEnabled?: boolean;
  isStorageFull?: boolean;
}

export type GlobalDropOverlayHook = ReturnType<typeof useGlobalDropOverlay>;

export function useGlobalDropOverlay(options: UseGlobalDropOverlayOptions) {
  const [isDragging, setIsDragging] = useState(false);
  const [dragClass, setDragClass] =
    useState<PatientAttachmentDragClass>('indeterminate');
  const dragCounter = useRef(0);
  const { onDrop } = options;
  const isEnabled = options.isEnabled ?? true;
  const isStorageFull = options.isStorageFull ?? false;

  const mouseRef = useRef<MousePosition>({ x: 0.5, y: 0.5 });
  const [mousePos, setMousePos] = useState<MousePosition>({ x: 0.5, y: 0.5 });
  const rafRef = useRef<number>(0);
  const classifySeqRef = useRef(0);

  const resetDragState = useCallback(() => {
    classifySeqRef.current += 1;
    dragCounter.current = 0;
    setIsDragging(false);
    setDragClass('indeterminate');
  }, []);

  const resolveDragClassification = useCallback(
    (dataTransfer: DataTransfer | null) => {
      if (!dataTransfer || isStorageFull) {
        return;
      }
      const sync = classifyPatientAttachmentDrag(dataTransfer);
      setDragClass(sync);
      if (sync !== 'indeterminate') {
        return;
      }
      const seq = ++classifySeqRef.current;
      void classifyPatientAttachmentDragAsync(dataTransfer).then((refined) => {
        if (seq !== classifySeqRef.current) {
          return;
        }
        if (refined === 'indeterminate') {
          return;
        }
        setDragClass(refined);
      });
    },
    [isStorageFull]
  );

  const handleDragEnter = useCallback(
    (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (!isEnabled) return;
      if (e.dataTransfer?.types?.includes('Files')) {
        if (!isStorageFull) {
          e.dataTransfer.dropEffect = 'copy';
        } else {
          e.dataTransfer.dropEffect = 'none';
        }
        dragCounter.current += 1;
        if (dragCounter.current === 1) {
          setIsDragging(true);
          if (!isStorageFull) {
            resolveDragClassification(e.dataTransfer);
          }
        }
      }
    },
    [isEnabled, isStorageFull, resolveDragClassification]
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

  const handleDragOver = useCallback(
    (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.dataTransfer?.types?.includes('Files')) {
        if (!isStorageFull) {
          e.dataTransfer.dropEffect = 'copy';
        } else {
          e.dataTransfer.dropEffect = 'none';
        }
      }
      const nx = e.clientX / window.innerWidth;
      const ny = e.clientY / window.innerHeight;
      mouseRef.current = { x: nx, y: ny };
      if (!rafRef.current) {
        rafRef.current = requestAnimationFrame(() => {
          setMousePos({ ...mouseRef.current });
          rafRef.current = 0;
        });
      }
      if (!isStorageFull && dragCounter.current > 0) {
        resolveDragClassification(e.dataTransfer);
      }
    },
    [isStorageFull, resolveDragClassification]
  );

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
      onDrop(e.dataTransfer);
    },
    [isEnabled, isStorageFull, onDrop, resetDragState]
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
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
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

  return {
    isDragging,
    isStorageFull,
    isInvalidFileDrag: dragClass === 'only_disallowed',
    mousePos
  };
}
