import type { GetInvoicesQueryParams } from './types';

export const invoicesKeys = {
  all: ['invoices'] as const,

  lists: () => [...invoicesKeys.all, 'list'] as const,
  list: (params?: GetInvoicesQueryParams) =>
    [...invoicesKeys.lists(), params] as const,

  details: () => [...invoicesKeys.all, 'detail'] as const,
  detail: (invoiceId: string) =>
    [...invoicesKeys.details(), invoiceId] as const,

  create: ['invoices', 'create'] as const,
  update: ['invoices', 'update'] as const,
  issue: ['invoices', 'issue'] as const,
  cancel: ['invoices', 'cancel'] as const,
  delete: ['invoices', 'delete'] as const,

  addPayment: ['invoices', 'payments', 'add'] as const,
  deletePayment: ['invoices', 'payments', 'delete'] as const
};
