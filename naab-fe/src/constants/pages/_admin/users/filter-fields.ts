import type { FilterFieldDefinition } from '@/@types/common/advanced-filters';
import type { TFunction } from 'i18next';

export function getAdminUsersFilterFields(
  t: TFunction
): FilterFieldDefinition[] {
  return [
    {
      id: 'name',
      label: t('adminUsers.columns.name'),
      type: 'string'
    },
    {
      id: 'email',
      label: t('adminUsers.columns.email'),
      type: 'string'
    },
    {
      id: 'isSuperAdmin',
      label: t('adminUsers.columns.role'),
      type: 'boolean'
    },
    {
      id: 'isArchived',
      label: t('adminUsers.columns.status'),
      type: 'boolean'
    }
  ];
}
