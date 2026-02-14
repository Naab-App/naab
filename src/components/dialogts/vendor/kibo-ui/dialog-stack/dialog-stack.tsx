'use client';

import type { Dispatch, HTMLAttributes, SetStateAction } from 'react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useControllableState } from 'radix-ui/internal';
import { DialogStackContext } from '@/components/dialogts/vendor/kibo-ui/dialog-stack/dialog-stack-context';
import { useDialogsStore } from '@/stores/dialogs/store';

export type DialogStackProps = HTMLAttributes<HTMLDivElement> & {
  open?: boolean;
  clickable?: boolean;
  onOpenChange?: (open: boolean) => void;
  defaultOpen?: boolean;
  onOverlayBack?: (activeIndex: number) => void;
};

export function DialogStack(props: DialogStackProps) {
  const {
    children,
    className,
    open,
    defaultOpen = false,
    onOpenChange,
    clickable = false,
    onOverlayBack,
    ...rest
  } = props;
  const [activeIndex, setActiveIndex] = useState(0);
  const [isOpen, setIsOpen] = useControllableState({
    defaultProp: defaultOpen,
    prop: open,
    onChange: onOpenChange
  });
  const reactId = useId();
  const dialogIdRef = useRef(`dialog-stack-${reactId}`);
  const resolvedIsOpen = isOpen ?? false;

  const setIsOpenState = useCallback<Dispatch<SetStateAction<boolean>>>(
    (value) => {
      if (typeof value === 'function') {
        const next = value(resolvedIsOpen);
        setIsOpen(Boolean(next));

        return;
      }

      setIsOpen(Boolean(value));
    },
    [resolvedIsOpen, setIsOpen]
  );

  const closeDialog = useCallback(() => {
    setIsOpen(false);
  }, [setIsOpen]);

  useEffect(() => {
    const dialogId = dialogIdRef.current;
    const { registerDialog, unregisterDialog } = useDialogsStore.getState();

    if (resolvedIsOpen) {
      registerDialog(dialogId, closeDialog);
    } else {
      unregisterDialog(dialogId);
    }

    return () => {
      unregisterDialog(dialogId);
    };
  }, [resolvedIsOpen, closeDialog]);

  useEffect(() => {
    if (!resolvedIsOpen) {
      setActiveIndex(0);
    }
  }, [resolvedIsOpen]);

  useEffect(() => {
    if (!resolvedIsOpen) {
      return;
    }

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      if (activeIndex > 0) {
        onOverlayBack?.(activeIndex);
        setActiveIndex((prev) => prev - 1);

        return;
      }

      setIsOpenState(false);
    };

    document.addEventListener('keydown', handleEscape, { capture: true });

    return () => {
      document.removeEventListener('keydown', handleEscape, { capture: true });
    };
  }, [resolvedIsOpen, activeIndex, onOverlayBack, setIsOpenState]);

  return (
    <DialogStackContext.Provider
      value={{
        dialogId: dialogIdRef.current,
        activeIndex,
        setActiveIndex,
        totalDialogs: 0,
        setTotalDialogs: () => {},
        heights: [],
        setHeight: () => {},
        isOpen: resolvedIsOpen,
        setIsOpen: setIsOpenState,
        clickable,
        onOverlayBack
      }}
    >
      <div className={className} {...rest}>
        {children}
      </div>
    </DialogStackContext.Provider>
  );
}
