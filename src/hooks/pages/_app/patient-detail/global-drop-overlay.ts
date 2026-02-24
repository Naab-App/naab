import { useCallback, useEffect, useRef, useState } from 'react';

export interface MousePosition {
  x: number;
  y: number;
}

interface UseGlobalDropOverlayOptions {
  onFilesDrop: (files: File[]) => void;
  isEnabled?: boolean;
  isStorageFull?: boolean;
}

export type GlobalDropOverlayHook = ReturnType<typeof useGlobalDropOverlay>;

export function useGlobalDropOverlay(options: UseGlobalDropOverlayOptions) {
  const [isDragging, setIsDragging] = useState(false);
  const dragCounter = useRef(0);
  const { onFilesDrop } = options;
  const isEnabled = options.isEnabled ?? true;
  const isStorageFull = options.isStorageFull ?? false;

  const mouseRef = useRef<MousePosition>({ x: 0.5, y: 0.5 });
  const [mousePos, setMousePos] = useState<MousePosition>({ x: 0.5, y: 0.5 });
  const rafRef = useRef<number>(0);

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
    const nx = e.clientX / window.innerWidth;
    const ny = e.clientY / window.innerHeight;
    mouseRef.current = { x: nx, y: ny };
    if (!rafRef.current) {
      rafRef.current = requestAnimationFrame(() => {
        setMousePos({ ...mouseRef.current });
        rafRef.current = 0;
      });
    }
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
    mousePos
  };
}
