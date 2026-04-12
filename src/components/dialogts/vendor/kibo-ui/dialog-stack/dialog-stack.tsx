'use client';

import type { Dispatch, HTMLAttributes, SetStateAction } from 'react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useHotkey } from '@tanstack/react-hotkeys';
import { useControllableState } from 'radix-ui/internal';
import { DialogStackContext } from '@/components/dialogts/vendor/kibo-ui/dialog-stack/dialog-stack-context';
import { useDialogToastLayerRegistration } from '@/hooks/common/use-dialog-toast-layer-registration';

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

  useDialogToastLayerRegistration(
    resolvedIsOpen,
    dialogIdRef.current,
    closeDialog
  );

  useEffect(() => {
    if (!resolvedIsOpen) {
      setActiveIndex(0);
    }
  }, [resolvedIsOpen]);

  useHotkey(
    'Escape',
    () => {
      if (activeIndex > 0) {
        onOverlayBack?.(activeIndex);
        setActiveIndex((prev) => prev - 1);

        return;
      }

      setIsOpenState(false);
    },
    {
      enabled: resolvedIsOpen,
      preventDefault: true,
      stopPropagation: true,
      ignoreInputs: false,
      conflictBehavior: 'allow'
    }
  );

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
