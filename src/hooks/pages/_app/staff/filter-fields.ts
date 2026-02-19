import { useMemo } from 'react';
import type { FilterFieldDefinition } from '@/@types/common/advanced-filters';
import { useTranslation } from 'react-i18next';

export function useStaffFilterFields(): FilterFieldDefinition[] {
  const { t } = useTranslation();

  return useMemo<FilterFieldDefinition[]>(
    () => [
      {
        id: 'name',
        label: t('staff.columns.name'),
        type: 'string'
      },
      {
        id: 'email',
        label: t('staff.columns.email'),
        type: 'string'
      },
      {
        id: 'role',
        label: t('staff.columns.role'),
        type: 'enum',
        options: [
          { label: t('staff.roles.owner'), value: 'owner' },
          { label: t('staff.roles.admin'), value: 'admin' },
          { label: t('staff.roles.dentist'), value: 'dentist' },
          { label: t('staff.roles.receptionist'), value: 'receptionist' }
        ]
      },
      {
        id: 'createdAt',
        label: t('staff.columns.joinedAt'),
        type: 'date'
      }
    ],
    [t]
  );
}
