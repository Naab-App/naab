import { v } from 'convex/values';
import { clinicQuery } from './functions';
import { PERMISSIONS } from './lib/rbac/constants';
import { requireDentistScopedAccess } from './model/authz/owned';
import { requireInvoice } from './model/clinical/records';

export const listForInvoice = clinicQuery({
  args: {
    invoiceId: v.id('invoices')
  },
  handler: async (ctx, args) => {
    const invoice = await requireInvoice(ctx, ctx.clinicId, args.invoiceId);
    requireDentistScopedAccess(
      ctx,
      invoice.dentistId,
      PERMISSIONS.MY_INVOICES_READ,
      PERMISSIONS.OTHER_INVOICES_READ
    );

    return await ctx.db
      .query('paymentRefunds')
      .withIndex('by_invoice', (q) => q.eq('invoiceId', invoice._id))
      .collect();
  }
});
