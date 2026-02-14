import { useCallback, useEffect, useId, useRef } from 'react';
import { useBlocker } from '@tanstack/react-router';
import { UnsavedChangesDialog } from '@/components/dialogts/common/unsaved-changes-dialog/unsaved-changes-dialog';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { useUnsavedChangesStore } from '@/stores/unsaved-changes';

interface UseUnsavedChangesOptions {
  isDirty: boolean;
  formName?: string;
  onLeave?: () => void;
}

export function useUnsavedChanges(options: UseUnsavedChangesOptions) {
  const { isDirty, formName, onLeave } = options;
  const { isAbove } = useBreakpoint();
  const isDesktop = isAbove('xl');
  const skipBlockingRef = useRef(false);
  const formId = useId();

  const registerForm = useUnsavedChangesStore((state) => state.registerForm);
  const unregisterForm = useUnsavedChangesStore(
    (state) => state.unregisterForm
  );
  const updateFormDiscard = useUnsavedChangesStore(
    (state) => state.updateFormDiscard
  );

  const handleStoreDiscard = useCallback(() => {
    skipBlockingRef.current = true;
    onLeave?.();
  }, [onLeave]);

  useEffect(() => {
    if (isDirty && isDesktop) {
      registerForm(formId, formName, handleStoreDiscard);
    } else {
      unregisterForm(formId);
    }

    return () => {
      unregisterForm(formId);
    };
  }, [
    isDirty,
    isDesktop,
    formId,
    formName,
    registerForm,
    unregisterForm,
    handleStoreDiscard
  ]);

  useEffect(() => {
    if (isDirty && isDesktop) {
      updateFormDiscard(formId, handleStoreDiscard);
    }
  }, [isDirty, isDesktop, formId, handleStoreDiscard, updateFormDiscard]);

  const shouldBlock = isDirty && isDesktop && !skipBlockingRef.current;

  const blocker = useBlocker({
    condition: shouldBlock
  });

  useEffect(() => {
    if (blocker.status === 'blocked' && skipBlockingRef.current) {
      blocker.proceed();
    }
  }, [blocker]);

  const skipBlockingAndNavigate = useCallback((navigateFn: () => void) => {
    skipBlockingRef.current = true;
    navigateFn();
  }, []);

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
      handleStoreDiscard();
      blocker.proceed();
    }
  }, [blocker, handleStoreDiscard]);

  return {
    dialog: (
      <UnsavedChangesDialog
        isOpen={blocker.status === 'blocked' && !skipBlockingRef.current}
        onStay={handleStay}
        onLeave={handleLeave}
      />
    ),
    isBlocked: blocker.status === 'blocked',
    skipBlockingAndNavigate
  };
}
