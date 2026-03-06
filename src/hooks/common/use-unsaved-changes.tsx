import { useCallback, useEffect, useId, useRef } from 'react';
import { useBlocker } from '@tanstack/react-router';
import { UnsavedChangesDialog } from '@/components/dialogts/common/unsaved-changes-dialog/unsaved-changes-dialog';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { useUnsavedChangesStore } from '@/stores/unsaved-changes';
import { useUserPreferencesStore } from '@/stores/user-preferences';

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
  const discardingRef = useRef(false);
  const formId = useId();
  const unsavedChangesBehaviour = useUserPreferencesStore(
    (state) => state.appearance.unsavedChangesBehaviour
  );
  const isDiscardMode = unsavedChangesBehaviour === 'discard';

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

  useEffect(() => {
    if (
      blocker.status === 'blocked' &&
      isDiscardMode &&
      !discardingRef.current
    ) {
      discardingRef.current = true;
      handleStoreDiscard();
      blocker.proceed();
    }
    if (blocker.status !== 'blocked') {
      discardingRef.current = false;
    }
  }, [blocker, isDiscardMode, handleStoreDiscard]);

  const skipBlockingAndNavigate = useCallback((navigateFn: () => void) => {
    skipBlockingRef.current = true;
    navigateFn();
  }, []);

  useEffect(() => {
    if (!shouldBlock || isDiscardMode) {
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
  }, [shouldBlock, isDiscardMode]);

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
        isOpen={
          blocker.status === 'blocked' &&
          !skipBlockingRef.current &&
          !isDiscardMode
        }
        onStay={handleStay}
        onLeave={handleLeave}
      />
    ),
    isBlocked: blocker.status === 'blocked',
    skipBlockingAndNavigate
  };
}
