import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/utils/common/cn';

interface UseClinicCardProps {
  id: string;
  role?: string | null;
  ownerName: string | null;
  isSelected: boolean;
  onSelect: (id: string) => void;
}

export function useClinicCard(props: UseClinicCardProps) {
  const { t } = useTranslation();

  const subtitle = useMemo(() => {
    if (props.role) {
      return t('selectClinic.invitations.roleLabel', {
        role: t(`staff.roles.${props.role}`)
      });
    }

    if (props.ownerName) {
      return t('switchClinic.clinicOwner', { name: props.ownerName });
    }

    return t('switchClinic.noOwner');
  }, [props.ownerName, props.role, t]);

  const rootClassName = cn(
    'flex min-w-0 items-center outline-none justify-between bg-background-surface/50 rounded-2xl px-5 border py-4 transition-colors duration-150 text-start w-full overflow-hidden',
    props.isSelected
      ? 'border-border-dark cursor-default'
      : 'cursor-pointer hover:bg-background-surface active:bg-background-surface/70 focus-within:bg-background-elevated/80 focus-visible:border-border-dark'
  );

  const handleSelect = useCallback(() => {
    props.onSelect(props.id);
  }, [props.id, props.onSelect]);

  return {
    subtitle,
    rootClassName,
    handleSelect
  };
}
