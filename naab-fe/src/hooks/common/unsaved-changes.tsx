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
  const { isDirty, formName, onLeave } = props;
  const isDesktop = useBreakpoint().isAbove('xl');
  const skipBlockingRef = useRef(false);
  const discardingRef = useRef(false);
  const formId = useId();
  const isDiscardMode =
    useUserPreferencesStore((s) => s.appearance.unsavedChangesBehaviour) ===
    'discard';
  const registerForm = useUnsavedChangesStore((s) => s.registerForm);
  const unregisterForm = useUnsavedChangesStore((s) => s.unregisterForm);

  const handleStoreDiscard = useCallback(() => {
    skipBlockingRef.current = true;
    onLeave?.();
  }, [onLeave]);

  useEffect(() => {
    if (!isDirty || !isDesktop) {
      unregisterForm(formId);

      return () => unregisterForm(formId);
    }
    registerForm(formId, formName, handleStoreDiscard);

    return () => unregisterForm(formId);
  }, [
    isDirty,
    isDesktop,
    formId,
    formName,
    registerForm,
    unregisterForm,
    handleStoreDiscard
  ]);

  const shouldBlock = isDirty && isDesktop && !skipBlockingRef.current;
  const blocker = useBlocker({ condition: shouldBlock });

  useEffect(() => {
    if (blocker.status !== 'blocked') {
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
  }, [blocker, isDiscardMode, handleStoreDiscard]);

  useEffect(() => {
    if (!shouldBlock || isDiscardMode) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);

    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [shouldBlock, isDiscardMode]);

  const skipBlockingAndNavigate = useCallback((navigateFn: () => void) => {
    skipBlockingRef.current = true;
    navigateFn();
  }, []);

  const handleStay = useCallback(() => {
    if (blocker.status === 'blocked') blocker.reset();
  }, [blocker]);

  const handleLeave = useCallback(() => {
    if (blocker.status === 'blocked') {
      handleStoreDiscard();
      blocker.proceed();
    }
  }, [blocker, handleStoreDiscard]);

  const isBlocked = blocker.status === 'blocked';

  return {
    dialog: (
      <UnsavedChangesDialog
        isOpen={isBlocked && !skipBlockingRef.current && !isDiscardMode}
        onStay={handleStay}
        onLeave={handleLeave}
      />
    ),
    isBlocked,
    skipBlockingAndNavigate
  };
}
