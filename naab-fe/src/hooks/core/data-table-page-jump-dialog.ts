import {
  type ChangeEvent,
  type FormEvent,
  useEffect,
  useRef,
  useState
} from 'react';
import { useTranslation } from 'react-i18next';
import { usePageCapabilitiesStore } from '@/stores/page-capabilities';
import { focusAutoFocusTarget } from '@/utils/common/can-auto-focus';

function clearNativeInputValidity(input: HTMLInputElement | null | undefined) {
  input?.setCustomValidity('');
}

function parsePageJumpValue(raw: string, maxPage: number): number | null {
  const page = Number(raw);
  if (!Number.isInteger(page) || page < 1 || page > maxPage) {
    return null;
  }

  return page;
}

export function useDataTablePageJumpDialog() {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const wasOpenRef = useRef(false);
  const [value, setValue] = useState('');
  const isOpen = usePageCapabilitiesStore(
    (s) => s.isDataTablePageJumpDialogOpen
  );
  const pageJumpTarget = usePageCapabilitiesStore(
    (s) => s.dataTablePageJumpTarget
  );
  const closeDialog = usePageCapabilitiesStore(
    (s) => s.closeDataTablePageJumpDialog
  );
  const maxPage = Math.max(pageJumpTarget?.pageCount ?? 1, 1);

  useEffect(() => {
    if (!isOpen) {
      wasOpenRef.current = false;

      return;
    }
    if (!pageJumpTarget) {
      closeDialog();

      return;
    }
    if (wasOpenRef.current) return;

    wasOpenRef.current = true;
    setValue(String(Math.min(pageJumpTarget.currentPage, maxPage)));
    const frameId = requestAnimationFrame(() => {
      clearNativeInputValidity(inputRef.current);
      focusAutoFocusTarget(inputRef.current, { selection: 'all' });
    });

    return () => cancelAnimationFrame(frameId);
  }, [closeDialog, isOpen, maxPage, pageJumpTarget]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const input = inputRef.current;
    if (!input || !pageJumpTarget) return;

    clearNativeInputValidity(input);
    const nextPage = parsePageJumpValue(input.value, maxPage);
    if (nextPage !== null) {
      pageJumpTarget.goToPage(nextPage);
      closeDialog();

      return;
    }
    input.setCustomValidity(
      t('common.dataTable.pageJump.validation', { count: maxPage })
    );
    input.reportValidity();
  };

  return {
    inputRef,
    isOpen,
    value,
    maxPage,
    title: t('common.dataTable.pageJump.title'),
    placeholder: t('common.dataTable.pageJump.placeholder', { count: maxPage }),
    handleOpenChange: (open: boolean) => {
      if (!open) closeDialog();
    },
    handleInputChange: (event: ChangeEvent<HTMLInputElement>) => {
      clearNativeInputValidity(event.currentTarget);
      setValue(event.currentTarget.value);
    },
    handleSubmit
  };
}
