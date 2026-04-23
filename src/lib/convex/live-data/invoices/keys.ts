import type { GetInvoicesQueryParams } from '../common/api-types';

export const keys = {
  all: ['invoices'] as const,

  lists: () => [...keys.all, 'list'] as const,
  list: (params?: GetInvoicesQueryParams) => [...keys.lists(), params] as const,

  details: () => [...keys.all, 'detail'] as const,
  detail: (invoiceId: string) => [...keys.details(), invoiceId] as const,

  create: ['invoices', 'create'] as const,
  update: ['invoices', 'update'] as const,
  issue: ['invoices', 'issue'] as const,
  cancel: ['invoices', 'cancel'] as const,
  delete: ['invoices', 'delete'] as const,

  addPayment: ['invoices', 'payments', 'add'] as const,
  updatePayment: ['invoices', 'payments', 'update'] as const,
  deletePayment: ['invoices', 'payments', 'delete'] as const
};

export const invoicesKeys = keys;
