import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { SelectClinicHook } from '@/hooks/pages/_auth/select-clinic';

interface UseClinicListProps {
  selectClinic: SelectClinicHook;
}

export function useClinicList(props: UseClinicListProps) {
  const { t } = useTranslation();

  const isEmpty = props.selectClinic.unifiedList.length === 0;
  const emptyTitle = useMemo(
    () => t('selectClinic.emptyState.noClinics'),
    [t]
  );

  return {
    isEmpty,
    emptyTitle
  };
}
