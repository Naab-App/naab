import { useCallback, useEffect, useId, useRef } from 'react';
import { useBlocker } from '@tanstack/react-router';
import { UnsavedChangesDialog } from '@/components/dialogts/common/unsaved-changes-dialog';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useUnsavedChangesStore } from '@/stores/unsaved-changes';
import { useUserPreferencesStore } from '@/stores/user-preferences';

interface UnsavedChangesPropsHook {
  isDirty: boolean;
  formName?: string;
  onLeave?: () => void;
}

export function useUnsavedChanges(props: UnsavedChangesPropsHook) {
  const isDesktop = useBreakpoint().isAbove('xl');
  const skipBlockingRef = useRef(false);
  const discardingRef = useRef(false);
  const formId = useId();
  const isDiscardMode =
    useUserPreferencesStore((s) => s.appearance.unsavedChangesBehaviour) ===
    'discard';
  const registerForm = useUnsavedChangesStore((s) => s.registerForm);
  const unregisterForm = useUnsavedChangesStore((s) => s.unregisterForm);

  useEffect(() => {
    if (!props.isDirty) {
      skipBlockingRef.current = false;
    }
  }, [props.isDirty]);

  const handleStoreDiscard = useCallback(() => {
    skipBlockingRef.current = true;
    props.onLeave?.();
  }, [props.onLeave]);

  useEffect(() => {
    if (!props.isDirty || !isDesktop) {
      return;
    }
    registerForm(formId, props.formName, handleStoreDiscard);

    return () => unregisterForm(formId);
  }, [
    props.isDirty,
    isDesktop,
    formId,
    props.formName,
    registerForm,
    unregisterForm,
    handleStoreDiscard
  ]);

  const shouldBlock =
    props.isDirty && isDesktop && !skipBlockingRef.current;
  const blocker = useBlocker({ condition: shouldBlock });
  const blockerStatus = blocker.status;

  useEffect(() => {
    if (blockerStatus !== 'blocked') {
      discardingRef.current = false;

      return;
    }
    if (skipBlockingRef.current) {
      blocker.proceed();

      return;
    }
    if (isDiscardMode && !discardingRef.current) {
      discardingRef.current = true;
      handleStoreDiscard();
      blocker.proceed();
    }
  }, [blocker, blockerStatus, isDiscardMode, handleStoreDiscard]);

  useEffect(() => {
    if (!shouldBlock || isDiscardMode) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);

    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [shouldBlock, isDiscardMode]);

  const handleStay = useCallback(() => {
    if (blockerStatus === 'blocked') {
      blocker.reset();
    }
  }, [blocker, blockerStatus]);

  const handleLeave = useCallback(() => {
    if (blockerStatus === 'blocked') {
      handleStoreDiscard();
      blocker.proceed();
    }
  }, [blocker, blockerStatus, handleStoreDiscard]);

  const isBlocked = blockerStatus === 'blocked';

  return {
    dialog: (
      <UnsavedChangesDialog
        isOpen={isBlocked && !skipBlockingRef.current && !isDiscardMode}
        onStay={handleStay}
        onLeave={handleLeave}
      />
    )
  };
}
