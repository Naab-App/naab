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

export function useDataTablePageJumpDialog() {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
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
    if (!isOpen) return;

    const target = usePageCapabilitiesStore.getState().dataTablePageJumpTarget;
    if (!target) {
      closeDialog();

      return;
    }

    const max = Math.max(target.pageCount, 1);
    setValue(String(Math.min(target.currentPage, max)));
    const frameId = requestAnimationFrame(() => {
      const input = inputRef.current;
      if (!input) return;
      input.setCustomValidity('');
      focusAutoFocusTarget(input, { selection: 'all' });
    });

    return () => cancelAnimationFrame(frameId);
  }, [closeDialog, isOpen]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const input = inputRef.current;
    const target = usePageCapabilitiesStore.getState().dataTablePageJumpTarget;
    if (!input || !target) return;

    const max = Math.max(target.pageCount, 1);
    const nextPage = Number(value);
    if (Number.isInteger(nextPage) && nextPage >= 1 && nextPage <= max) {
      target.goToPage(nextPage);
      closeDialog();

      return;
    }
    input.setCustomValidity(
      t('common.dataTable.pageJump.validation', { count: max })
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
      event.currentTarget.setCustomValidity('');
      setValue(event.currentTarget.value);
    },
    handleSubmit
  };
}
