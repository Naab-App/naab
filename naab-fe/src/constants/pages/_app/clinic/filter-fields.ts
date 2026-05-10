import type { FilterFieldDefinition } from '@/@types/common/advanced-filters';
import type { TFunction } from 'i18next';

export function getClinicDentistFilterFields(
  t: TFunction
): FilterFieldDefinition[] {
  return [
    {
      id: 'dentistName',
      label: t('clinic.tables.topDoctors.columns.name'),
      type: 'string'
    },
    {
      id: 'commissionRate',
      label: t('clinic.tables.topDoctors.columns.rate'),
      type: 'number'
    },
    {
      id: 'procedureCount',
      label: t('clinic.tables.topDoctors.columns.procedures'),
      type: 'number'
    },
    {
      id: 'totalEarnings',
      label: t('clinic.tables.topDoctors.columns.earnings'),
      type: 'number'
    }
  ];
}

export function getClinicTransactionFilterFields(
  t: TFunction
): FilterFieldDefinition[] {
  return [
    {
      id: 'invoiceNumber',
      label: t('clinic.tables.transactions.columns.invoice'),
      type: 'string'
    },
    {
      id: 'totalAmount',
      label: t('clinic.tables.transactions.columns.total'),
      type: 'number'
    },
    {
      id: 'clinicShare',
      label: t('clinic.tables.transactions.columns.clinic'),
      type: 'number'
    },
    {
      id: 'dentistShare',
      label: t('clinic.tables.transactions.columns.dentist'),
      type: 'number'
    },
    {
      id: 'receivedAt',
      label: t('clinic.tables.transactions.columns.date'),
      type: 'string'
    }
  ];
}

export function getClinicExpenseFilterFields(
  t: TFunction
): FilterFieldDefinition[] {
  return [
    {
      id: 'category',
      label: t('clinic.tables.expenses.columns.category'),
      type: 'enum',
      options: [
        {
          label: t('clinic.tables.expenses.categoryStockPurchase'),
          value: 'stock_purchase'
        },
        {
          label: t('clinic.tables.expenses.categoryOther'),
          value: 'other'
        }
      ]
    },
    {
      id: 'totalAmount',
      label: t('clinic.tables.expenses.columns.amount'),
      type: 'number'
    },
    {
      id: 'notes',
      label: t('clinic.tables.expenses.columns.notes'),
      type: 'string'
    },
    {
      id: 'createdAt',
      label: t('clinic.tables.expenses.columns.date'),
      type: 'string'
    }
  ];
}
