import { hooks } from './hooks';
import { keys } from './keys';
import { queryOptions } from './query-options';
import { functions } from './requests';

export * from './types';
export * from './cache-utils';

export const invoices = {
  hooks,
  keys,
  queryOptions,
  functions
};

export { invoicesKeys } from './keys';
export {
  getInvoicesFn,
  getInvoiceFn,
  createInvoiceFn,
  updateInvoiceFn,
  issueInvoiceFn,
  cancelInvoiceFn,
  addInvoicePaymentFn,
  deleteInvoicePaymentFn,
  deleteInvoiceFn
} from './requests';
export {
  invoicesListQueryOptions,
  invoiceDetailQueryOptions
} from './query-options';
