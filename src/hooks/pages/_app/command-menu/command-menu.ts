import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  CalendarPlusIcon,
  LightningIcon,
  NotePencilIcon,
  UsersThreeIcon
} from '@phosphor-icons/react';
import { toast } from 'sonner';

import type { CommandAction } from '../../../../@types/pages/_app/command-menu';

export function useCommandMenu(
  open: boolean,
  onOpenChange: (open: boolean) => void
) {
  const [search, setSearch] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      inputRef.current?.focus({ preventScroll: true });
    }
  }, [open]);

  const toggleOpen = useCallback(
    (value: boolean) => {
      if (!value) {
        setSearch('');
      }
      onOpenChange(value);
    },
    [onOpenChange]
  );

  const quickActions: CommandAction[] = useMemo(
    () => [
      {
        value: 'new-patient',
        label: 'إضافة مريض جديد',
        description: 'ملف قصير لتجربة التدفق.',
        icon: UsersThreeIcon,
        action: () => toast.success('تم إنشاء ملف المريض (تجريبي).')
      },
      {
        value: 'schedule-appointment',
        label: 'حجز موعد',
        description: 'افتح المجدول بسرعة.',
        icon: CalendarPlusIcon,
        action: () => toast.message('تم فتح المجدول (تجريبي).')
      },
      {
        value: 'triage-inbox',
        label: 'تنظيم الوارد',
        description: 'مرر ووزع الرسائل.',
        icon: LightningIcon,
        action: () => toast.info('تمت محاكاة تنظيم الوارد.')
      },
      {
        value: 'draft-note',
        label: 'كتابة ملاحظة طبية',
        description: 'ابدأ ملاحظة فارغة.',
        icon: NotePencilIcon,
        action: () => toast.success('تم فتح محرر الملاحظات (تجريبي).')
      }
    ],
    []
  );

  const handleSelect = useCallback(
    (value: string) => {
      const action = quickActions.find((item) => item.value === value);
      action?.action?.();
      toggleOpen(false);
    },
    [toggleOpen, quickActions]
  );

  return {
    search,
    setSearch,
    inputRef,
    quickActions,
    handleSelect,
    toggleOpen
  };
}
