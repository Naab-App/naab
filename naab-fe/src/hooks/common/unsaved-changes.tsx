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
  const formId = useId();
  const isDiscardMode =
    useUserPreferencesStore((s) => s.appearance.unsavedChangesBehaviour) ===
    'discard';
  const registerForm = useUnsavedChangesStore((s) => s.registerForm);
  const unregisterForm = useUnsavedChangesStore((s) => s.unregisterForm);

  const discardAndUnblock = useCallback(() => {
    skipBlockingRef.current = true;
    props.onLeave?.();
  }, [props.onLeave]);

  useEffect(() => {
    if (!props.isDirty || !isDesktop) return;

    registerForm(formId, props.formName, discardAndUnblock);

    return () => unregisterForm(formId);
  }, [
    props.isDirty,
    isDesktop,
    formId,
    props.formName,
    registerForm,
    unregisterForm,
    discardAndUnblock
  ]);

  const shouldBlock =
    props.isDirty && isDesktop && !skipBlockingRef.current;
  const blocker = useBlocker({ condition: shouldBlock });

  useEffect(() => {
    if (blocker.status !== 'blocked') return;

    if (skipBlockingRef.current) {
      blocker.proceed();

      return;
    }

    if (isDiscardMode) {
      discardAndUnblock();
      blocker.proceed();
    }
  }, [blocker, isDiscardMode, discardAndUnblock]);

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
    if (blocker.status === 'blocked') blocker.reset();
  }, [blocker]);

  const handleLeave = useCallback(() => {
    if (blocker.status === 'blocked') {
      discardAndUnblock();
      blocker.proceed();
    }
  }, [blocker, discardAndUnblock]);

  const showDialog =
    blocker.status === 'blocked' &&
    !skipBlockingRef.current &&
    !isDiscardMode;

  return {
    dialog: (
      <UnsavedChangesDialog
        isOpen={showDialog}
        onStay={handleStay}
        onLeave={handleLeave}
      />
    )
  };
}
