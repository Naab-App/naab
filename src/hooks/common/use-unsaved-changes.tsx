import { useCallback, useEffect } from 'react';

import { useBlocker } from '@tanstack/react-router';

import { UnsavedChangesDialog } from '@/components/common/unsaved-changes-dialog';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';

interface UseUnsavedChangesOptions {
  isDirty: boolean;
  onLeave?: () => void;
}

export function useUnsavedChanges(options: UseUnsavedChangesOptions) {
  const { isDirty, onLeave } = options;
  const { isAbove } = useBreakpoint();
  const isDesktop = isAbove('xl');

  const shouldBlock = isDirty && isDesktop;

  const blocker = useBlocker({
    condition: shouldBlock
  });

  useEffect(() => {
    if (!shouldBlock) {
      return;
    }

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [shouldBlock]);

  const handleStay = useCallback(() => {
    if (blocker.status === 'blocked') {
      blocker.reset();
    }
  }, [blocker]);

  const handleLeave = useCallback(() => {
    if (blocker.status === 'blocked') {
      onLeave?.();
      blocker.proceed();
    }
  }, [blocker, onLeave]);

  const dialog = (
    <UnsavedChangesDialog
      isOpen={blocker.status === 'blocked'}
      onStay={handleStay}
      onLeave={handleLeave}
    />
  );

  return {
    dialog,
    isBlocked: blocker.status === 'blocked'
  };
}
